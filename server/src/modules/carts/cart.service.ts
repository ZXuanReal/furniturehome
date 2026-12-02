import { prisma } from '../../config/database';
import { ApiError } from '../../utils/ApiError';

async function getOrCreateCart(userId: bigint) {
  let cart = await prisma.cart.findUnique({ where: { userId } });
  if (!cart) {
    cart = await prisma.cart.create({ data: { userId } });
  }
  return cart;
}

export const cartService = {
  async getCart(userId: string) {
    const cart = await getOrCreateCart(BigInt(userId));
    const items = await prisma.cartItem.findMany({
      where: { cartId: cart.id },
      include: {
        variant: {
          include: {
            product: {
              include: {
                images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = items.map((item) => {
      const unitPrice = Number(item.variant.price);
      return {
        id: item.id.toString(),
        variantId: item.variantId.toString(),
        quantity: item.quantity,
        unitPrice,
        lineTotal: unitPrice * item.quantity,
        productId: item.variant.product.id.toString(),
        productName: item.variant.product.name,
        productSlug: item.variant.product.slug,
        imageUrl: item.variant.product.images[0]?.imageUrl ?? null,
        variant: item.variant,
      };
    });

    const subtotal = formatted.reduce((s, i) => s + i.lineTotal, 0);
    const totalQuantity = formatted.reduce((s, i) => s + i.quantity, 0);

    return {
      id: cart.id.toString(),
      items: formatted,
      subtotal,
      totalQuantity,
    };
  },

  async addItem(userId: string, variantId: string, quantity: number) {
    const vid = BigInt(variantId);
    const variant = await prisma.productVariant.findUnique({
      where: { id: vid },
      include: { product: true },
    });

    if (!variant || !variant.isActive || variant.product.status === 'INACTIVE') {
      throw ApiError.notFound('Phiên bản sản phẩm không tồn tại hoặc đã ngừng kinh doanh');
    }

    const cart = await getOrCreateCart(BigInt(userId));
    const existing = await prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cart.id, variantId: vid } },
    });

    const targetQty = (existing?.quantity ?? 0) + quantity;
    if (targetQty > variant.stockQuantity) {
      throw ApiError.badRequest(
        `Số lượng tồn kho hiện tại chỉ còn ${variant.stockQuantity} sản phẩm`
      );
    }

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: targetQty },
      });
    } else {
      await prisma.cartItem.create({
        data: { cartId: cart.id, variantId: vid, quantity },
      });
    }

    return this.getCart(userId);
  },

  async updateItem(userId: string, itemId: string, quantity: number) {
    const cart = await getOrCreateCart(BigInt(userId));
    const item = await prisma.cartItem.findFirst({
      where: { id: BigInt(itemId), cartId: cart.id },
      include: { variant: true },
    });
    if (!item) throw ApiError.notFound('Không tìm thấy sản phẩm trong giỏ hàng');

    if (quantity > item.variant.stockQuantity) {
      throw ApiError.badRequest(
        `Số lượng tồn kho hiện tại chỉ còn ${item.variant.stockQuantity} sản phẩm`
      );
    }

    await prisma.cartItem.update({
      where: { id: item.id },
      data: { quantity },
    });

    return this.getCart(userId);
  },

  async removeItem(userId: string, itemId: string) {
    const cart = await getOrCreateCart(BigInt(userId));
    const item = await prisma.cartItem.findFirst({
      where: { id: BigInt(itemId), cartId: cart.id },
    });
    if (!item) throw ApiError.notFound('Không tìm thấy sản phẩm trong giỏ hàng');

    await prisma.cartItem.delete({ where: { id: item.id } });
    return this.getCart(userId);
  },

  async clearCart(userId: string) {
    const cart = await getOrCreateCart(BigInt(userId));
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } });
    return this.getCart(userId);
  },
};
