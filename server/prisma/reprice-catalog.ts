import { PrismaClient } from '@prisma/client';

function roundTo10k(value: number): number {
  return Math.round(value / 10_000) * 10_000;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function resolveBasePriceRange(name: string, categorySlug: string): [number, number] {
  const n = name.toLowerCase();

  // Nhóm phụ kiện decor nhỏ: 320k - 750k
  if (
    n.includes('bình') ||
    n.includes('lọ') ||
    n.includes('gối') ||
    n.includes('khay') ||
    n.includes('tranh') ||
    n.includes('đèn bàn') ||
    n.includes('đèn ngủ') ||
    n.includes('đồng hồ') ||
    n.includes('giỏ')
  ) {
    return [320_000, 750_000];
  }

  // Nhóm đèn sàn, đèn thả, thảm, gương, tab đầu giường: 780k - 1.380k
  if (
    n.includes('đèn') ||
    n.includes('thảm') ||
    n.includes('gương') ||
    n.includes('tab') ||
    n.includes('đầu giường') ||
    categorySlug === 'den-va-trang-tri'
  ) {
    return [780_000, 1_380_000];
  }

  // Nhóm bàn lớn, sofa, giường, tủ áo: 2.350k - 4.050k (biến thể cao nhất tối đa ~4.99tr)
  if (
    n.includes('sofa') ||
    n.includes('giường') ||
    n.includes('tủ quần áo') ||
    n.includes('tủ áo') ||
    n.includes('bàn ăn')
  ) {
    return [2_350_000, 4_050_000];
  }

  // Nhóm bàn làm việc, bàn trang điểm, kệ sách, kệ tivi, tủ phụ: 1.350k - 2.450k
  if (
    n.includes('bàn làm việc') ||
    n.includes('bàn trang điểm') ||
    n.includes('kệ sách') ||
    n.includes('kệ tivi') ||
    n.includes('kệ tv') ||
    n.includes('tủ') ||
    n.includes('kệ')
  ) {
    return [1_350_000, 2_450_000];
  }

  // Nhóm ghế, bàn trà, bàn phụ: 950k - 1.850k
  if (
    n.includes('ghế') ||
    n.includes('bàn trà') ||
    n.includes('bàn phụ') ||
    n.includes('bàn góc') ||
    n.includes('đôn')
  ) {
    return [950_000, 1_850_000];
  }

  // Fallback theo danh mục
  switch (categorySlug) {
    case 'sofa':
    case 'giuong-ngu':
      return [2_350_000, 3_950_000];
    case 'ban-tra-ke-tivi':
    case 'ban-lam-viec-ke-sach':
    case 'ban-ghe-an':
      return [1_150_000, 2_250_000];
    default:
      return [950_000, 1_950_000];
  }
}

export async function repriceCatalog(prisma: PrismaClient) {
  const products = await prisma.product.findMany({
    include: {
      category: { select: { slug: true } },
      variants: { orderBy: [{ price: 'asc' }, { id: 'asc' }] },
    },
    orderBy: { id: 'asc' },
  });

  let updatedVariants = 0;
  let saleProductsCount = 0;
  let minPrice = Infinity;
  let maxPrice = 0;
  let sumMinPrices = 0;

  const updates: Array<{ id: bigint; price: number; originalPrice: number | null }> = [];

  for (let pIdx = 0; pIdx < products.length; pIdx++) {
    const product = products[pIdx];
    const [rangeMin, rangeMax] = resolveBasePriceRange(
      product.name,
      product.category?.slug ?? ''
    );

    // Phân bổ đều trong khoảng giá của từng nhóm sản phẩm
    const ratio = ((pIdx * 7 + Number(product.id) * 3) % 11) / 10; // 0.0 -> 1.0
    const basePrice = roundTo10k(rangeMin + (rangeMax - rangeMin) * ratio);

    // Chỉ khoảng ~15-17% sản phẩm (14/84 món) có chương trình sale (neo giá);
    // đa số sản phẩm còn lại để originalPrice = null
    const isOnSale = pIdx % 6 === 0;
    if (isOnSale) saleProductsCount++;

    const discountMultiplier = 1.14 + (pIdx % 3) * 0.04; // 1.14, 1.18, 1.22 (~12% - 18% off)

    let productMin = Infinity;
    for (let vIdx = 0; vIdx < product.variants.length; vIdx++) {
      const variant = product.variants[vIdx];
      const rawPrice = basePrice * (1 + vIdx * 0.07);
      const newPrice = clamp(roundTo10k(rawPrice), 300_000, 4_990_000);
      const newOriginalPrice = isOnSale
        ? roundTo10k(newPrice * discountMultiplier)
        : null;

      updates.push({
        id: variant.id,
        price: newPrice,
        originalPrice: newOriginalPrice,
      });

      updatedVariants++;
      if (newPrice < productMin) productMin = newPrice;
      if (newPrice < minPrice) minPrice = newPrice;
      if (newPrice > maxPrice) maxPrice = newPrice;
    }

    if (productMin !== Infinity) {
      sumMinPrices += productMin;
    }
  }

  // Batch update theo từng nhóm 25 bản ghi trong transaction để nhanh trên Neon PostgreSQL
  const chunkSize = 25;
  for (let i = 0; i < updates.length; i += chunkSize) {
    const chunk = updates.slice(i, i + chunkSize);
    await prisma.$transaction(
      chunk.map((u) =>
        prisma.productVariant.update({
          where: { id: u.id },
          data: {
            price: u.price,
            originalPrice: u.originalPrice,
          },
        })
      )
    );
  }

  const avgProductPrice = products.length > 0 ? Math.round(sumMinPrices / products.length) : 0;

  console.log(
    `Repriced ${updatedVariants} variants across ${products.length} products | Min: ${minPrice.toLocaleString('vi-VN')} ₫ | Max: ${maxPrice.toLocaleString('vi-VN')} ₫ | Avg product price: ${avgProductPrice.toLocaleString('vi-VN')} ₫ | On-sale products: ${saleProductsCount}/${products.length} (${Math.round((saleProductsCount / Math.max(1, products.length)) * 100)}%)`
  );
}

if (require.main === module) {
  const prisma = new PrismaClient();
  repriceCatalog(prisma)
    .catch((err) => {
      console.error('Reprice catalog error:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
