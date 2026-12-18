import { FunctionDeclaration, Type } from '@google/genai';
import { productService } from '../products/product.service';
import { couponService } from '../coupons/coupon.service';
import { orderService } from '../orders/order.service';
import { checkRoomFit } from '../../utils/roomFit';
import { JwtPayload } from '../../utils/jwt';

export interface SuggestedProductDto {
  id: string;
  slug: string;
  name: string;
  defaultVariantId: string | null;
  minPrice: number;
  imageUrl: string | null;
  dimensions: string | null;
}

export interface ChatCouponDto {
  code: string;
  description: string;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const DETAIL_CACHE_TTL_MS = 60 * 1000;
const detailCache = new Map<string, CacheEntry<unknown>>();

export const CHAT_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: 'search_products',
    description:
      'Tìm kiếm và lọc sản phẩm nội thất công khai theo từ khóa, danh mục/không gian, phong cách, chất liệu, màu sắc, mức giá hoặc kích thước tối đa (cm).',
    parameters: {
      type: Type.OBJECT,
      properties: {
        search: { type: Type.STRING, description: 'Từ khóa tên sản phẩm hoặc mã SKU' },
        category: { type: Type.STRING, description: 'Slug danh mục (VD: phong-khach, sofa, ban-an)' },
        style: { type: Type.STRING, description: 'Slug phong cách (VD: scandinavian, japandi)' },
        material: { type: Type.STRING, description: 'Chất liệu (VD: Gỗ sồi, Vải nỉ)' },
        color: { type: Type.STRING, description: 'Màu sắc' },
        minPrice: { type: Type.NUMBER, description: 'Giá tối thiểu (VNĐ)' },
        maxPrice: { type: Type.NUMBER, description: 'Giá tối đa (VNĐ)' },
        maxWidth: { type: Type.NUMBER, description: 'Chiều rộng tối đa (cm)' },
        maxDepth: { type: Type.NUMBER, description: 'Chiều sâu tối đa (cm)' },
        maxHeight: { type: Type.NUMBER, description: 'Chiều cao tối đa (cm)' },
      },
    },
  },
  {
    name: 'get_product_detail',
    description: 'Lấy thông tin chi tiết, giá, tồn kho, kích thước và ảnh của một sản phẩm theo ID hoặc slug.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        slugOrId: { type: Type.STRING, description: 'ID hoặc slug của sản phẩm' },
      },
      required: ['slugOrId'],
    },
  },
  {
    name: 'check_room_fit',
    description:
      'Kiểm tra xem sản phẩm kích thước (prodW x prodD cm) có đặt vừa không gian phòng (roomW x roomL cm) với tối thiểu 60 cm lối đi hay không.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        prodW: { type: Type.NUMBER, description: 'Chiều rộng sản phẩm (cm)' },
        prodD: { type: Type.NUMBER, description: 'Chiều sâu sản phẩm (cm)' },
        roomW: { type: Type.NUMBER, description: 'Chiều rộng phòng/khu vực đặt đồ (cm)' },
        roomL: { type: Type.NUMBER, description: 'Chiều dài phòng/khu vực đặt đồ (cm)' },
      },
      required: ['prodW', 'prodD', 'roomW', 'roomL'],
    },
  },
  {
    name: 'list_active_coupons',
    description: 'Liệt kê các mã giảm giá công khai đang còn hiệu lực và còn lượt sử dụng.',
    parameters: {
      type: Type.OBJECT,
      properties: {},
    },
  },
  {
    name: 'get_my_orders',
    description: 'Tra cứu danh sách và trạng thái đơn hàng của chính khách hàng đang đăng nhập.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        status: {
          type: Type.STRING,
          description: 'Lọc trạng thái đơn (PENDING, CONFIRMED, PROCESSING, SHIPPING, COMPLETED, CANCELLED)',
        },
      },
    },
  },
];

function formatDimensions(variant?: {
  widthCm?: unknown;
  depthCm?: unknown;
  heightCm?: unknown;
}): string | null {
  if (!variant) return null;
  const w = variant.widthCm !== null && variant.widthCm !== undefined ? Number(variant.widthCm) : null;
  const d = variant.depthCm !== null && variant.depthCm !== undefined ? Number(variant.depthCm) : null;
  const h = variant.heightCm !== null && variant.heightCm !== undefined ? Number(variant.heightCm) : null;
  if (w === null || d === null || h === null) return null;
  return `${w} × ${d} × ${h} cm`;
}

function toSuggestedProduct(p: any): SuggestedProductDto {
  const firstVariant = Array.isArray(p.variants) && p.variants.length > 0 ? p.variants[0] : null;
  const firstImage = Array.isArray(p.images) && p.images.length > 0 ? p.images[0]?.imageUrl : null;
  return {
    id: String(p.id),
    slug: String(p.slug),
    name: String(p.name),
    defaultVariantId: firstVariant ? String(firstVariant.id) : null,
    minPrice: Number(p.minPrice ?? firstVariant?.price ?? 0),
    imageUrl: firstImage ? String(firstImage) : null,
    dimensions: formatDimensions(firstVariant),
  };
}

function formatCouponDescription(c: {
  discountType: string;
  discountValue: number;
  maxDiscount: number | null;
  minOrderAmount: number;
}): string {
  const base =
    c.discountType === 'PERCENTAGE'
      ? `Giảm ${c.discountValue}%${
          c.maxDiscount ? ` tối đa ${c.maxDiscount.toLocaleString('vi-VN')}đ` : ''
        }`
      : `Giảm ${c.discountValue.toLocaleString('vi-VN')}đ`;
  return c.minOrderAmount > 0
    ? `${base} cho đơn từ ${c.minOrderAmount.toLocaleString('vi-VN')}đ`
    : base;
}

export async function executeReadOnlyTool(
  toolName: string,
  args: Record<string, any> = {},
  user?: JwtPayload
): Promise<any> {
  switch (toolName) {
    case 'search_products': {
      const res = await productService.listPublic({
        search: typeof args.search === 'string' ? args.search : undefined,
        category: typeof args.category === 'string' ? args.category : undefined,
        style: typeof args.style === 'string' ? args.style : undefined,
        material: typeof args.material === 'string' ? args.material : undefined,
        color: typeof args.color === 'string' ? args.color : undefined,
        minPrice: typeof args.minPrice === 'number' ? args.minPrice : undefined,
        maxPrice: typeof args.maxPrice === 'number' ? args.maxPrice : undefined,
        maxWidth: typeof args.maxWidth === 'number' ? args.maxWidth : undefined,
        maxDepth: typeof args.maxDepth === 'number' ? args.maxDepth : undefined,
        maxHeight: typeof args.maxHeight === 'number' ? args.maxHeight : undefined,
        sort: 'newest',
        page: 1,
        limit: 5,
      });

      const items = (res.items || []).map(toSuggestedProduct);
      return {
        items,
        total: res.meta?.total ?? items.length,
      };
    }

    case 'get_product_detail': {
      const slugOrId = String(args.slugOrId ?? '').trim();
      if (!slugOrId) {
        return { error: 'Thiếu mã hoặc slug sản phẩm' };
      }

      const cached = detailCache.get(slugOrId);
      let detail: any;
      if (cached && cached.expiresAt > Date.now()) {
        detail = cached.value;
      } else {
        detail = await productService.getDetail(slugOrId);
        detailCache.set(slugOrId, {
          value: detail,
          expiresAt: Date.now() + DETAIL_CACHE_TTL_MS,
        });
      }

      return {
        product: toSuggestedProduct(detail),
        description: detail.description ?? null,
        warrantyMonths: detail.warrantyMonths ?? 12,
        category: detail.category?.name ?? null,
        brand: detail.brand?.name ?? null,
        variants: (detail.variants || []).map((v: any) => ({
          id: String(v.id),
          sku: v.sku,
          color: v.color,
          material: v.material,
          price: Number(v.price),
          stockQuantity: v.stockQuantity,
          dimensions: formatDimensions(v),
        })),
      };
    }

    case 'check_room_fit': {
      return checkRoomFit(
        Number(args.prodW),
        Number(args.prodD),
        Number(args.roomW),
        Number(args.roomL)
      );
    }

    case 'list_active_coupons': {
      const coupons = await couponService.listPublicActive();
      return {
        coupons: coupons.map((c) => ({
          code: c.code,
          description: formatCouponDescription(c),
        })),
      };
    }

    case 'get_my_orders': {
      if (!user?.userId) {
        return {
          requireLogin: true,
          action: 'REQUIRE_LOGIN',
          message: 'Khách hàng cần đăng nhập để tra cứu đơn hàng của mình.',
        };
      }

      // Zero Trust: strictly lock to verified JWT userId; ignore any LLM-supplied userId
      const statusFilter = typeof args.status === 'string' ? args.status : undefined;
      const rawOrders = await orderService.listMyOrders(user.userId, statusFilter);
      const orderList = Array.isArray(rawOrders) ? rawOrders : (rawOrders as any)?.items ?? [];

      return {
        orders: orderList.slice(0, 5).map((o: any) => ({
          id: String(o.id),
          orderCode: String(o.orderCode),
          orderStatus: String(o.orderStatus),
          paymentStatus: String(o.paymentStatus),
          totalAmount: Number(o.totalAmount),
          createdAt: o.createdAt instanceof Date ? o.createdAt.toISOString() : o.createdAt,
          items: Array.isArray(o.items)
            ? o.items.map((it: any) => ({
                productName: it.productName,
                sku: it.sku,
                quantity: it.quantity,
                unitPrice: Number(it.unitPrice),
              }))
            : [],
        })),
      };
    }

    default:
      return { error: `Tool "${toolName}" không được hỗ trợ.` };
  }
}
