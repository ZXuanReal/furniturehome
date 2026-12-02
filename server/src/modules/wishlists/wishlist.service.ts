import { prisma } from '../../config/database';
import { ApiError } from '../../utils/ApiError';

async function getOrCreateWishlist(userId: bigint) {
  let wl = await prisma.wishlist.findUnique({ where: { userId } });
  if (!wl) wl = await prisma.wishlist.create({ data: { userId } });
  return wl;
}

export const wishlistService = {
  async getWishlist(userId: string) {
    const wl = await getOrCreateWishlist(BigInt(userId));
    const items = await prisma.wishlistItem.findMany({
      where: { wishlistId: wl.id },
      include: {
        product: {
          include: {
            category: true,
            variants: { where: { isActive: true }, orderBy: { price: 'asc' } },
            images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }], take: 1 },
            reviews: { where: { status: 'VISIBLE' }, select: { rating: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return items.map((item) => ({
      id: item.id.toString(),
      productId: item.productId.toString(),
      createdAt: item.createdAt,
      product: {
        ...item.product,
        minPrice: item.product.variants[0] ? Number(item.product.variants[0].price) : 0,
        totalStock: item.product.variants.reduce((s, v) => s + v.stockQuantity, 0),
      },
    }));
  },

  async addProduct(userId: string, productId: string) {
    const pid = BigInt(productId);
    const product = await prisma.product.findUnique({ where: { id: pid } });
    if (!product) throw ApiError.notFound('Không tìm thấy sản phẩm');

    const wl = await getOrCreateWishlist(BigInt(userId));
    await prisma.wishlistItem.upsert({
      where: { wishlistId_productId: { wishlistId: wl.id, productId: pid } },
      update: {},
      create: { wishlistId: wl.id, productId: pid },
    });

    return this.getWishlist(userId);
  },

  async removeProduct(userId: string, productId: string) {
    const wl = await getOrCreateWishlist(BigInt(userId));
    await prisma.wishlistItem.deleteMany({
      where: { wishlistId: wl.id, productId: BigInt(productId) },
    });
    return this.getWishlist(userId);
  },
};
