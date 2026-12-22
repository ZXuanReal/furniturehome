import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { slugify } from '../../utils/generateOrderCode';
import { recordActivityLog } from '../../utils/activityLogger';

const DETAIL_CACHE_TTL_MS = 60_000;
const DETAIL_CACHE_MAX_SIZE = 120;
const detailCache = new Map<string, { data: unknown; expiresAt: number }>();

export function clearProductDetailCache() {
  detailCache.clear();
}

function resolveCompareGroup(input: {
  name: string;
  categoryId?: bigint | string | null;
  categoryName?: string | null;
  categorySlug?: string | null;
}): { key: string; label: string } {
  const n = input.name.trim().toLowerCase();

  // 1. Ưu tiên danh từ chính ở đầu tên sản phẩm (VD: "Bàn góc Sofa" -> Bàn, "Giường ngủ đầu giường bọc nỉ" -> Giường, "Bàn kèm tủ phụ" -> Bàn)
  if (/^(?:bộ\s+)?sofa(?:\s|$)/.test(n)) return { key: 'sofa', label: 'Sofa' };
  if (/^(?:bộ\s+)?đèn(?:\s|$)/.test(n)) return { key: 'den', label: 'Đèn chiếu sáng' };
  if (/^(?:bộ\s+)?thảm(?:\s|$)/.test(n)) return { key: 'tham', label: 'Thảm trải sàn' };
  if (/^(?:bộ\s+)?gương(?:\s|$)/.test(n)) return { key: 'guong', label: 'Gương' };
  if (/^(?:bộ\s+)?(?:tab|tủ|đảo bếp)(?:\s|$)/.test(n)) return { key: 'tu', label: 'Tủ & Lưu trữ' };
  if (/^(?:bộ\s+)?giường(?:\s|$)/.test(n)) return { key: 'giuong', label: 'Giường ngủ' };
  if (/^(?:bộ\s+)?bàn(?:\s|$)/.test(n)) return { key: 'ban', label: 'Bàn' };
  if (/^(?:bộ\s+)?(?:ghế|đôn)(?:\s|$)/.test(n)) return { key: 'ghe', label: 'Ghế' };
  if (/^(?:bộ\s+)?(?:kệ|giá sách)(?:\s|$)/.test(n)) return { key: 'ke', label: 'Kệ' };
  if (/^(?:bộ\s+)?(?:tranh|bình|lọ|chậu|đồng hồ|gối|khay|giỏ)(?:\s|$)/.test(n)) {
    return { key: 'decor', label: 'Đồ trang trí' };
  }

  // 2. Fallback theo từ khóa trong tên
  if (n.includes('đèn')) return { key: 'den', label: 'Đèn chiếu sáng' };
  if (n.includes('thảm')) return { key: 'tham', label: 'Thảm trải sàn' };
  if (n.includes('gương')) return { key: 'guong', label: 'Gương' };
  if (n.includes('tab') || n.includes('đầu giường') || n.includes('tủ') || n.includes('đảo bếp')) {
    return { key: 'tu', label: 'Tủ & Lưu trữ' };
  }
  if (n.includes('sofa')) return { key: 'sofa', label: 'Sofa' };
  if (n.includes('giường')) return { key: 'giuong', label: 'Giường ngủ' };
  if (n.includes('bàn')) return { key: 'ban', label: 'Bàn' };
  if (n.includes('ghế') || n.includes('đôn')) return { key: 'ghe', label: 'Ghế' };
  if (n.includes('kệ')) return { key: 'ke', label: 'Kệ' };
  if (
    n.includes('tranh') ||
    n.includes('bình') ||
    n.includes('lọ') ||
    n.includes('chậu') ||
    n.includes('đồng hồ') ||
    n.includes('gối') ||
    n.includes('khay') ||
    n.includes('giỏ')
  ) {
    return { key: 'decor', label: 'Đồ trang trí' };
  }

  return {
    key: input.categoryId?.toString() || input.categorySlug || 'other',
    label: input.categoryName || 'Nội thất',
  };
}

function enrichProduct<
  T extends {
    variants: Array<{ price: Prisma.Decimal; originalPrice: Prisma.Decimal | null; stockQuantity: number; isActive: boolean }>;
    reviews?: Array<{ rating: number }>;
    productStyles?: Array<{ style: unknown }>;
  }
>(product: T) {
  const activeVariants = product.variants.filter((v) => v.isActive);
  const prices = activeVariants.map((v) => Number(v.price));
  const origPrices = activeVariants
    .map((v) => (v.originalPrice ? Number(v.originalPrice) : null))
    .filter((v): v is number => v !== null);
  const totalStock = activeVariants.reduce((sum, v) => sum + v.stockQuantity, 0);
  const reviewCount = product.reviews?.length ?? 0;
  const avgRating =
    reviewCount > 0
      ? Number(
          (
            product.reviews!.reduce((sum, r) => sum + r.rating, 0) / reviewCount
          ).toFixed(1)
        )
      : 0;

  return {
    ...product,
    styles: product.productStyles ? product.productStyles.map((ps) => ps.style) : [],
    minPrice: prices.length ? Math.min(...prices) : 0,
    maxOriginalPrice: origPrices.length ? Math.max(...origPrices) : null,
    totalStock,
    avgRating,
    reviewCount,
  };
}

export const productService = {
  async listPublic(query: {
    search?: string;
    category?: string;
    brandId?: string;
    style?: string;
    material?: string;
    color?: string;
    minPrice?: number;
    maxPrice?: number;
    maxWidth?: number;
    maxDepth?: number;
    maxHeight?: number;
    featured?: boolean;
    sort: 'newest' | 'price_asc' | 'price_desc' | 'best_seller';
    page: number;
    limit: number;
  }) {
    const where: Prisma.ProductWhereInput = {
      status: { not: 'INACTIVE' },
    };

    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
        {
          variants: {
            some: { sku: { contains: query.search, mode: 'insensitive' } },
          },
        },
      ];
    }

    if (query.category) {
      const cat = await prisma.category.findFirst({
        where: /^\d+$/.test(query.category)
          ? { id: BigInt(query.category) }
          : { slug: query.category },
        include: { children: { select: { id: true } } },
      });
      if (cat) {
        const catIds = [cat.id, ...cat.children.map((c) => c.id)];
        where.categoryId = { in: catIds };
      } else {
        where.categoryId = BigInt(-1);
      }
    }

    if (query.brandId && /^\d+$/.test(query.brandId)) {
      where.brandId = BigInt(query.brandId);
    }

    if (query.style) {
      where.productStyles = {
        some: {
          style: /^\d+$/.test(query.style)
            ? { id: BigInt(query.style) }
            : { slug: query.style },
        },
      };
    }

    if (query.featured !== undefined) {
      where.isFeatured = query.featured;
    }

    const variantFilter: Prisma.ProductVariantWhereInput = { isActive: true };
    if (query.material) {
      variantFilter.material = { contains: query.material, mode: 'insensitive' };
    }
    if (query.color) {
      variantFilter.color = { contains: query.color, mode: 'insensitive' };
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      variantFilter.price = {
        ...(query.minPrice !== undefined ? { gte: query.minPrice } : {}),
        ...(query.maxPrice !== undefined ? { lte: query.maxPrice } : {}),
      };
    }
    if (query.maxWidth !== undefined) {
      variantFilter.widthCm = { lte: query.maxWidth };
    }
    if (query.maxDepth !== undefined) {
      variantFilter.depthCm = { lte: query.maxDepth };
    }
    if (query.maxHeight !== undefined) {
      variantFilter.heightCm = { lte: query.maxHeight };
    }

    where.variants = { some: variantFilter };

    const allMatched = await prisma.product.findMany({
      where,
      include: {
        category: true,
        brand: true,
        variants: { where: { isActive: true }, orderBy: { price: 'asc' } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        productStyles: { include: { style: true } },
        reviews: { where: { status: 'VISIBLE' }, select: { rating: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    let enriched = allMatched.map((p) => enrichProduct(p));

    if (query.sort === 'price_asc') {
      enriched.sort((a, b) => a.minPrice - b.minPrice);
    } else if (query.sort === 'price_desc') {
      enriched.sort((a, b) => b.minPrice - a.minPrice);
    } else if (query.sort === 'best_seller') {
      const sales = await prisma.orderItem.groupBy({
        by: ['variantId'],
        _sum: { quantity: true },
      });
      const variantSales = new Map<string, number>();
      for (const s of sales) {
        if (s.variantId) variantSales.set(s.variantId.toString(), s._sum.quantity ?? 0);
      }
      enriched.sort((a, b) => {
        const sa = a.variants.reduce((acc, v) => acc + (variantSales.get(v.id.toString()) ?? 0), 0);
        const sb = b.variants.reduce((acc, v) => acc + (variantSales.get(v.id.toString()) ?? 0), 0);
        return sb - sa;
      });
    }

    const total = enriched.length;
    const totalPages = Math.max(1, Math.ceil(total / query.limit));
    const start = (query.page - 1) * query.limit;
    const paginated = enriched.slice(start, start + query.limit);

    return {
      items: paginated,
      meta: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages,
      },
    };
  },

  async getFilterMetadata() {
    const variants = await prisma.productVariant.findMany({
      where: { isActive: true },
      select: {
        material: true,
        color: true,
        colorHex: true,
        price: true,
        widthCm: true,
        depthCm: true,
        heightCm: true,
      },
    });

    const materialCounts = new Map<string, number>();
    const colorStats = new Map<string, { hex: string | null; count: number }>();

    for (const v of variants) {
      if (v.material) {
        materialCounts.set(v.material, (materialCounts.get(v.material) ?? 0) + 1);
      }
      if (v.color) {
        const prev = colorStats.get(v.color);
        colorStats.set(v.color, {
          hex: prev?.hex ?? v.colorHex,
          count: (prev?.count ?? 0) + 1,
        });
      }
    }

    const materials = Array.from(materialCounts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'vi'))
      .map(([name]) => name);

    const colors = Array.from(colorStats.entries())
      .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0], 'vi'))
      .map(([name, info]) => ({ name, hex: info.hex }));

    return {
      materials,
      colors,
      priceBounds: {
        min: variants.length ? Math.min(...variants.map((v) => Number(v.price))) : 0,
        max: variants.length ? Math.max(...variants.map((v) => Number(v.price))) : 0,
      },
    };
  },

  async getDetail(slugOrId: string) {
    const cached = detailCache.get(slugOrId);
    if (cached) {
      if (cached.expiresAt > Date.now()) {
        return cached.data;
      }
      detailCache.delete(slugOrId);
    }

    const product = await prisma.product.findFirst({
      where: /^\d+$/.test(slugOrId) ? { id: BigInt(slugOrId) } : { slug: slugOrId },
      include: {
        category: { include: { parent: true } },
        brand: true,
        variants: { where: { isActive: true }, orderBy: { price: 'asc' } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        productStyles: { include: { style: true } },
        reviews: {
          where: { status: 'VISIBLE' },
          include: { user: { select: { fullName: true, avatar: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!product) {
      throw ApiError.notFound('Không tìm thấy sản phẩm');
    }

    const styleIds = product.productStyles.map((ps) => ps.styleId);
    const relatedRaw = await prisma.product.findMany({
      where: {
        id: { not: product.id },
        status: 'ACTIVE',
        OR: [
          ...(styleIds.length > 0
            ? [{ productStyles: { some: { styleId: { in: styleIds } } } }]
            : []),
          { categoryId: product.categoryId },
        ],
      },
      take: 4,
      include: {
        category: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, slug: true } },
        variants: {
          where: { isActive: true },
          orderBy: { price: 'asc' },
          select: {
            id: true,
            color: true,
            colorHex: true,
            price: true,
            originalPrice: true,
            stockQuantity: true,
            isActive: true,
          },
        },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
        reviews: { where: { status: 'VISIBLE' }, select: { rating: true } },
      },
    });

    const result = {
      ...enrichProduct(product),
      coordinatedProducts: relatedRaw.map((p) => enrichProduct(p)),
    };

    if (detailCache.size >= DETAIL_CACHE_MAX_SIZE) {
      const oldestKey = detailCache.keys().next().value;
      if (oldestKey !== undefined) {
        detailCache.delete(oldestKey);
      }
    }

    const expiresAt = Date.now() + DETAIL_CACHE_TTL_MS;
    const keys = new Set([slugOrId, product.slug, product.id.toString()]);
    for (const key of keys) {
      detailCache.set(key, { data: result, expiresAt });
    }

    return result;
  },

  async compareProducts(idsParam: string) {
    const ids = Array.from(
      new Set(
        idsParam
          .split(',')
          .map((s) => s.trim())
          .filter((s) => /^\d+$/.test(s))
      )
    ).slice(0, 3);

    if (ids.length < 2) {
      throw ApiError.badRequest('Vui lòng chọn từ 2 đến 3 sản phẩm cùng loại để so sánh');
    }

    const products = await prisma.product.findMany({
      where: { id: { in: ids.map((id) => BigInt(id)) } },
      include: {
        category: true,
        brand: true,
        variants: { where: { isActive: true }, orderBy: { price: 'asc' } },
        images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
        productStyles: { include: { style: true } },
        reviews: { where: { status: 'VISIBLE' }, select: { rating: true } },
      },
    });

    if (products.length < 2) {
      throw ApiError.badRequest('Vui lòng chọn từ 2 đến 3 sản phẩm cùng loại để so sánh');
    }

    const groups = products.map((p) =>
      resolveCompareGroup({
        name: p.name,
        categoryId: p.category?.id,
        categoryName: p.category?.name,
        categorySlug: p.category?.slug,
      })
    );
    const uniqueGroupKeys = new Set(groups.map((g) => g.key));
    if (uniqueGroupKeys.size > 1) {
      throw ApiError.badRequest('Chỉ có thể so sánh các sản phẩm thuộc cùng một loại/danh mục');
    }

    const byId = new Map(products.map((p) => [p.id.toString(), enrichProduct(p)]));
    return ids
      .map((id) => byId.get(id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  },

  async getVariants(productId: string) {
    return prisma.productVariant.findMany({
      where: { productId: BigInt(productId), isActive: true },
      orderBy: { price: 'asc' },
    });
  },

  // Admin methods
  async listAdmin(query: { search?: string; status?: string; page?: number; limit?: number }) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 15;
    const where: Prisma.ProductWhereInput = {};
    if (query.status && query.status !== 'ALL') {
      where.status = query.status;
    }
    if (query.search) {
      where.OR = [
        { name: { contains: query.search, mode: 'insensitive' } },
        { variants: { some: { sku: { contains: query.search, mode: 'insensitive' } } } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          category: true,
          brand: true,
          variants: { orderBy: { id: 'asc' } },
          images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
          productStyles: { include: { style: true } },
          reviews: { select: { rating: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      items: items.map((p) => enrichProduct(p)),
      meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  },

  async createProduct(
    data: {
      categoryId: string;
      brandId?: string | null;
      name: string;
      slug?: string;
      description?: string | null;
      specifications?: Record<string, unknown> | null;
      warrantyMonths: number;
      status: string;
      isFeatured: boolean;
      styleIds: string[];
      variants: Array<{
        sku: string;
        color?: string | null;
        colorHex?: string | null;
        material?: string | null;
        widthCm?: number | null;
        heightCm?: number | null;
        depthCm?: number | null;
        price: number;
        originalPrice?: number | null;
        stockQuantity: number;
        minStockLevel: number;
        isActive: boolean;
      }>;
      images: Array<{ imageUrl: string; isPrimary: boolean; sortOrder: number }>;
    },
    actorId: string
  ) {
    const baseSlug = data.slug ? slugify(data.slug) : slugify(data.name);
    const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const created = await prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          categoryId: BigInt(data.categoryId),
          brandId: data.brandId ? BigInt(data.brandId) : null,
          name: data.name,
          slug,
          description: data.description ?? null,
          specifications: (data.specifications ?? undefined) as Prisma.InputJsonValue | undefined,
          warrantyMonths: data.warrantyMonths,
          status: data.status,
          isFeatured: data.isFeatured,
          productStyles: {
            create: data.styleIds.map((sid) => ({ styleId: BigInt(sid) })),
          },
          images: {
            create: data.images.map((img, idx) => ({
              imageUrl: img.imageUrl,
              isPrimary: idx === 0 ? true : img.isPrimary,
              sortOrder: img.sortOrder ?? idx,
            })),
          },
          variants: {
            create: data.variants.map((v) => ({
              sku: v.sku.toUpperCase(),
              color: v.color ?? null,
              colorHex: v.colorHex ?? null,
              material: v.material ?? null,
              widthCm: v.widthCm ?? null,
              heightCm: v.heightCm ?? null,
              depthCm: v.depthCm ?? null,
              price: v.price,
              originalPrice: v.originalPrice ?? null,
              stockQuantity: v.stockQuantity,
              minStockLevel: v.minStockLevel,
              isActive: v.isActive,
            })),
          },
        },
        include: { variants: true, images: true, category: true, brand: true },
      });

      for (const v of product.variants) {
        if (v.stockQuantity > 0) {
          await tx.inventoryTransaction.create({
            data: {
              variantId: v.id,
              userId: BigInt(actorId),
              transactionType: 'IMPORT',
              quantity: v.stockQuantity,
              stockBefore: 0,
              stockAfter: v.stockQuantity,
              referenceType: 'PRODUCT_CREATE',
              referenceId: product.id,
              reason: 'Khởi tạo tồn kho khi thêm sản phẩm mới',
            },
          });
        }
      }

      await recordActivityLog(
        {
          userId: BigInt(actorId),
          action: 'CREATE_PRODUCT',
          entityType: 'PRODUCT',
          entityId: product.id,
          newData: { name: product.name, slug: product.slug },
        },
        tx
      );

      return product;
    });

    clearProductDetailCache();
    return created;
  },

  async updateProduct(
    id: string,
    data: {
      categoryId?: string;
      brandId?: string | null;
      name?: string;
      slug?: string;
      description?: string | null;
      specifications?: Record<string, unknown> | null;
      warrantyMonths?: number;
      status?: string;
      isFeatured?: boolean;
      styleIds?: string[];
      variants?: Array<{
        id?: string;
        sku: string;
        color?: string | null;
        colorHex?: string | null;
        material?: string | null;
        widthCm?: number | null;
        heightCm?: number | null;
        depthCm?: number | null;
        price: number;
        originalPrice?: number | null;
        stockQuantity: number;
        minStockLevel: number;
        isActive: boolean;
      }>;
      images?: Array<{ imageUrl: string; isPrimary: boolean; sortOrder: number }>;
    },
    actorId: string
  ) {
    const pid = BigInt(id);
    const existing = await prisma.product.findUnique({
      where: { id: pid },
      include: { variants: true },
    });
    if (!existing) throw ApiError.notFound('Không tìm thấy sản phẩm');

    const updated = await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: pid },
        data: {
          ...(data.categoryId ? { categoryId: BigInt(data.categoryId) } : {}),
          ...(data.brandId !== undefined
            ? { brandId: data.brandId ? BigInt(data.brandId) : null }
            : {}),
          ...(data.name !== undefined ? { name: data.name } : {}),
          ...(data.slug !== undefined ? { slug: slugify(data.slug) } : {}),
          ...(data.description !== undefined ? { description: data.description } : {}),
          ...(data.specifications !== undefined
            ? { specifications: data.specifications as Prisma.InputJsonValue }
            : {}),
          ...(data.warrantyMonths !== undefined ? { warrantyMonths: data.warrantyMonths } : {}),
          ...(data.status !== undefined ? { status: data.status } : {}),
          ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
        },
      });

      if (data.styleIds) {
        await tx.productStyle.deleteMany({ where: { productId: pid } });
        if (data.styleIds.length > 0) {
          await tx.productStyle.createMany({
            data: data.styleIds.map((sid) => ({ productId: pid, styleId: BigInt(sid) })),
          });
        }
      }

      if (data.images) {
        await tx.productImage.deleteMany({ where: { productId: pid } });
        if (data.images.length > 0) {
          await tx.productImage.createMany({
            data: data.images.map((img, idx) => ({
              productId: pid,
              imageUrl: img.imageUrl,
              isPrimary: idx === 0 ? true : img.isPrimary,
              sortOrder: img.sortOrder ?? idx,
            })),
          });
        }
      }

      if (data.variants) {
        const incomingIds = data.variants
          .filter((v) => v.id && /^\d+$/.test(v.id))
          .map((v) => BigInt(v.id!));

        // Soft deactivate removed variants if they have order items, else delete
        const toRemove = existing.variants.filter((ev) => !incomingIds.includes(ev.id));
        for (const rem of toRemove) {
          const orderCount = await tx.orderItem.count({ where: { variantId: rem.id } });
          if (orderCount > 0) {
            await tx.productVariant.update({ where: { id: rem.id }, data: { isActive: false } });
          } else {
            await tx.productVariant.delete({ where: { id: rem.id } });
          }
        }

        for (const v of data.variants) {
          if (v.id && /^\d+$/.test(v.id)) {
            await tx.productVariant.update({
              where: { id: BigInt(v.id) },
              data: {
                sku: v.sku.toUpperCase(),
                color: v.color ?? null,
                colorHex: v.colorHex ?? null,
                material: v.material ?? null,
                widthCm: v.widthCm ?? null,
                heightCm: v.heightCm ?? null,
                depthCm: v.depthCm ?? null,
                price: v.price,
                originalPrice: v.originalPrice ?? null,
                stockQuantity: v.stockQuantity,
                minStockLevel: v.minStockLevel,
                isActive: v.isActive,
              },
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: pid,
                sku: v.sku.toUpperCase(),
                color: v.color ?? null,
                colorHex: v.colorHex ?? null,
                material: v.material ?? null,
                widthCm: v.widthCm ?? null,
                heightCm: v.heightCm ?? null,
                depthCm: v.depthCm ?? null,
                price: v.price,
                originalPrice: v.originalPrice ?? null,
                stockQuantity: v.stockQuantity,
                minStockLevel: v.minStockLevel,
                isActive: v.isActive,
              },
            });
          }
        }
      }

      await recordActivityLog(
        {
          userId: BigInt(actorId),
          action: 'UPDATE_PRODUCT',
          entityType: 'PRODUCT',
          entityId: pid,
          oldData: { name: existing.name },
          newData: { name: data.name ?? existing.name },
        },
        tx
      );

      return tx.product.findUnique({
        where: { id: pid },
        include: { variants: true, images: true, category: true, brand: true },
      });
    });

    clearProductDetailCache();
    return updated;
  },

  async deleteProduct(id: string, actorId: string) {
    const pid = BigInt(id);
    const variants = await prisma.productVariant.findMany({ where: { productId: pid } });
    const variantIds = variants.map((v) => v.id);
    const [orderItemCount, inventoryTxCount, inventoryReqCount] =
      variantIds.length > 0
        ? await Promise.all([
            prisma.orderItem.count({ where: { variantId: { in: variantIds } } }),
            prisma.inventoryTransaction.count({ where: { variantId: { in: variantIds } } }),
            prisma.inventoryRequest.count({ where: { variantId: { in: variantIds } } }),
          ])
        : [0, 0, 0];

    const hasOrders = orderItemCount > 0;
    const hasInventoryHistory = inventoryTxCount > 0 || inventoryReqCount > 0;

    if (hasOrders || hasInventoryHistory) {
      const archived = await prisma.product.update({
        where: { id: pid },
        data: { status: 'INACTIVE' },
      });
      await recordActivityLog({
        userId: BigInt(actorId),
        action: 'ARCHIVE_PRODUCT',
        entityType: 'PRODUCT',
        entityId: pid,
        newData: {
          reason: hasOrders ? 'HAS_ORDERS' : 'HAS_INVENTORY_HISTORY',
          orderItemCount,
          inventoryTxCount,
          inventoryReqCount,
        },
      });
      clearProductDetailCache();
      return {
        archived: true,
        reason: hasOrders ? 'HAS_ORDERS' : 'HAS_INVENTORY_HISTORY',
        product: archived,
      };
    }

    await prisma.product.delete({ where: { id: pid } });
    await recordActivityLog({
      userId: BigInt(actorId),
      action: 'DELETE_PRODUCT',
      entityType: 'PRODUCT',
      entityId: pid,
    });
    clearProductDetailCache();
    return { deleted: true };
  },
};
