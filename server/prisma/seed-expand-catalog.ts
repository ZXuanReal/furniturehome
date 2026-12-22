import { PrismaClient } from '@prisma/client';

/**
 * Pool ảnh đa nguồn (Unsplash + Pexels) đã được kiểm chứng HTTP 200 image/* theo nhóm sản phẩm.
 */
export const IMAGE_POOLS = {
  sofa: [
    'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80',
    'https://images.pexels.com/photos/276583/pexels-photo-276583.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1000&q=80',
    'https://images.pexels.com/photos/6510974/pexels-photo-6510974.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80',
    'https://images.pexels.com/photos/6970027/pexels-photo-6970027.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1540574163026-643ea20ade25?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1550254478-ead40cc54513?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1774280918099-599d2647621c?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1788396408394-b8e46d19272c?auto=format&fit=crop&w=1000&q=80',
  ],
  armchair: [
    'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1761818645928-47e5dad8ec76?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1583309600587-b80b20aa2983?auto=format&fit=crop&w=1000&q=80',
    'https://images.pexels.com/photos/6438750/pexels-photo-6438750.jpeg?auto=compress&cs=tinysrgb&w=1000',
  ],
  coffeeTable: [
    'https://images.unsplash.com/photo-1605774337664-7a846e9cdf17?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1649011327045-624a1bd2c3e7?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1792541823204-97a4d32569b1?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80',
  ],
  tvStand: [
    'https://images.unsplash.com/photo-1615210230840-69c07c13b4d1?auto=format&fit=crop&w=1000&q=80',
    'https://plus.unsplash.com/premium_photo-1683141318297-75a3d8e86476?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1577979749830-f1d742b96791?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1697457943633-baf43cd28f1c?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1724582586508-8f06117dc979?auto=format&fit=crop&w=1000&q=80',
    'https://images.pexels.com/photos/12277013/pexels-photo-12277013.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'https://images.unsplash.com/photo-1618220179428-22790b461013?auto=format&fit=crop&w=1000&q=80',
  ],
  bed: [
    'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80',
    'https://images.pexels.com/photos/7546276/pexels-photo-7546276.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/flagged/photo-1588262134683-a808270418e8?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1647949849240-143a5da605ca?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1520277739336-7bf67edfa768?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1676152466751-054c5cb0af27?auto=format&fit=crop&w=1000&q=80',
  ],
  wardrobe: [
    'https://images.unsplash.com/photo-1558997519-83ea9252edf8?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1782730951536-d81badeca960?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1723641286498-8f8b9dda1765?auto=format&fit=crop&w=1000&q=80',
    'https://plus.unsplash.com/premium_photo-1683141318297-75a3d8e86476?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1558997519-83ea9252edf8?auto=format&fit=crop&w=1000&q=80',
  ],
  nightstand: [
    'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1784653549308-e69b05d0ef82?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1614635884840-85cf80d23844?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1787539386488-2d287f4438b7?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1647949849240-143a5da605ca?auto=format&fit=crop&w=1000&q=80',
  ],
  diningTable: [
    'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1596900749995-57cec6ddb861?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1590938401285-eba3a552ece4?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1000&q=80',
    'https://images.pexels.com/photos/534151/pexels-photo-534151.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'https://images.pexels.com/photos/2062426/pexels-photo-2062426.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1000&q=80',
  ],
  diningChair: [
    'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1590938401285-eba3a552ece4?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1769987030170-6090978e06cb?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&w=1000&q=80',
    'https://images.pexels.com/photos/12277013/pexels-photo-12277013.jpeg?auto=compress&cs=tinysrgb&w=1000',
  ],
  desk: [
    'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1656646424931-489bf1f16b01?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1777896193454-8b4863264f0b?auto=format&fit=crop&w=1000&q=80',
    'https://images.pexels.com/photos/8369211/pexels-photo-8369211.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'https://images.unsplash.com/photo-1530018607912-eff2daa1bac4?auto=format&fit=crop&w=1000&q=80',
  ],
  officeChair: [
    'https://images.unsplash.com/photo-1688578735972-b61ec274df7b?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1656646424931-489bf1f16b01?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80',
  ],
  bookshelf: [
    'https://images.unsplash.com/photo-1594620302200-9a762244a156?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1768573263829-483ffb02c81d?auto=format&fit=crop&w=1000&q=80',
    'https://images.pexels.com/photos/2883049/pexels-photo-2883049.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'https://images.unsplash.com/photo-1777896193454-8b4863264f0b?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1594620302200-9a762244a156?auto=format&fit=crop&w=1000&q=80',
  ],
  lamp: [
    'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1000&q=80',
    'https://images.pexels.com/photos/35392792/pexels-photo-35392792.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80',
    'https://images.pexels.com/photos/5825529/pexels-photo-5825529.jpeg?auto=compress&cs=tinysrgb&w=1000',
    'https://images.unsplash.com/photo-1760611656291-128702722197?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1747380755806-6ff15b05076a?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1596900749995-57cec6ddb861?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1793022072280-4a43f74f9190?auto=format&fit=crop&w=1000&q=80',
  ],
  rug: [
    'https://images.unsplash.com/photo-1600166898405-da9535204843?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1600166898405-da9535204843?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80',
  ],
  decor: [
    'https://images.unsplash.com/photo-1648244644371-7bad99fe9132?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1629359322339-ec1551b9edcc?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1612196808214-b8e1d6145a8c?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1502920873987-ac48e660a95d?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1641154739138-b8823ccae2a0?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1618832479672-07d622002c20?auto=format&fit=crop&w=1000&q=80',
  ],
};

type PoolGroup = keyof typeof IMAGE_POOLS;

function resolveProductGroup(slug: string, name: string, categorySlug: string): PoolGroup {
  const s = `${slug} ${name}`.toLowerCase();
  if (s.includes('sofa') || s.includes('ghe-bang')) return 'sofa';
  if (s.includes('tham')) return 'rug';
  if (s.includes('den-')) return 'lamp';
  if (s.includes('ke-tivi') || s.includes('sideboard') || s.includes('tu-ruou') || s.includes('tu-bep')) return 'tvStand';
  if (s.includes('ban-tra') || s.includes('ban-goc')) return 'coffeeTable';
  if (s.includes('giuong')) return 'bed';
  if (s.includes('tu-quan-ao') || s.includes('tu-ngan-keo') || s.includes('tu-giay')) return 'wardrobe';
  if (s.includes('tab-dau-giuong') || s.includes('trang-diem')) return 'nightstand';
  if (s.includes('ban-an') || s.includes('dao-bep')) return 'diningTable';
  if (s.includes('ghe-an') || s.includes('ghe-bar')) return 'diningChair';
  if (s.includes('ban-lam-viec') || s.includes('ban-hoc')) return 'desk';
  if (s.includes('cong-thai-hoc') || s.includes('ghe-lam-viec') || s.includes('giam-doc') || s.includes('ghe-xoay')) {
    return 'officeChair';
  }
  if (s.includes('ke-sach') || s.includes('tu-ho-so')) return 'bookshelf';
  if (s.includes('ghe-')) return 'armchair';
  if (categorySlug === 'sofa') return 'sofa';
  if (categorySlug === 'ban-tra-ke-tivi') return 'coffeeTable';
  if (categorySlug === 'giuong-ngu') return 'bed';
  if (categorySlug === 'ban-ghe-an') return 'diningTable';
  if (categorySlug === 'ban-lam-viec-ke-sach') return 'desk';
  return 'decor';
}

interface VariantPreset {
  suffix: string;
  color: string;
  colorHex: string;
  material: string;
  priceMultiplier: number;
  widthScale: number;
}

const WOOD_CASEGOOD_PRESETS: VariantPreset[] = [
  { suffix: 'SO', color: 'Sồi Tự Nhiên', colorHex: '#C9A87C', material: 'Gỗ sồi Bắc Âu', priceMultiplier: 1.0, widthScale: 1.0 },
  { suffix: 'OC', color: 'Nâu Óc Chó', colorHex: '#6B4F3B', material: 'Gỗ óc chó tự nhiên', priceMultiplier: 1.14, widthScale: 1.12 },
  { suffix: 'KR', color: 'Trắng Kem', colorHex: '#EAE3D5', material: 'Gỗ tần bì sơn mờ', priceMultiplier: 0.96, widthScale: 0.92 },
  { suffix: 'CH', color: 'Đen Charcoal', colorHex: '#2F3132', material: 'Gỗ sồi nhuộm tối', priceMultiplier: 1.08, widthScale: 1.18 },
  { suffix: 'TB', color: 'Tần Bì Sáng', colorHex: '#DFC7A7', material: 'Gỗ tần bì nguyên khối', priceMultiplier: 1.04, widthScale: 1.05 },
];

const UPHOLSTERY_PRESETS: VariantPreset[] = [
  { suffix: 'IV', color: 'Trắng Kem Ivory', colorHex: '#EDE6DA', material: 'Vải Bouclé cao cấp', priceMultiplier: 1.0, widthScale: 1.0 },
  { suffix: 'OL', color: 'Xanh Ô Liu', colorHex: '#556150', material: 'Vải Nỉ Linen', priceMultiplier: 0.96, widthScale: 0.95 },
  { suffix: 'GR', color: 'Xám Đá', colorHex: '#7D807D', material: 'Vải Bố dệt thô', priceMultiplier: 1.08, widthScale: 1.1 },
  { suffix: 'BR', color: 'Nâu Da Bò', colorHex: '#9A5B37', material: 'Da Microfiber', priceMultiplier: 1.16, widthScale: 1.15 },
  { suffix: 'BE', color: 'Be Cát', colorHex: '#D8CBB8', material: 'Nhung Gân mềm', priceMultiplier: 1.04, widthScale: 1.04 },
];

const DECOR_LAMP_PRESETS: VariantPreset[] = [
  { suffix: 'OW', color: 'Trắng Sứ Mờ', colorHex: '#F2EDE4', material: 'Gốm & Đồng chải', priceMultiplier: 1.0, widthScale: 1.0 },
  { suffix: 'SG', color: 'Xanh Xô Thơm', colorHex: '#84947F', material: 'Gốm Men Mờ', priceMultiplier: 1.06, widthScale: 1.1 },
  { suffix: 'BR', color: 'Đồng Cổ Điển', colorHex: '#9F7A4D', material: 'Hợp kim & Kính mờ', priceMultiplier: 1.12, widthScale: 1.15 },
  { suffix: 'BK', color: 'Đen Nhám', colorHex: '#2E3033', material: 'Thép sơn tĩnh điện', priceMultiplier: 0.95, widthScale: 0.95 },
  { suffix: 'TR', color: 'Đất Nung Ấm', colorHex: '#B66E57', material: 'Đất nung thủ công', priceMultiplier: 1.08, widthScale: 1.05 },
];

function roundVnd(val: number): number {
  return Math.max(250000, Math.round(val / 50000) * 50000);
}

export async function seedExpandCatalog(prisma: PrismaClient) {
  console.log('Running FurniHome catalog expansion (brands, styles, 3-4 variants/product & 24 new products)...');

  const adminUser = await prisma.user.findUnique({ where: { email: 'admin@furnihome.vn' } });

  // 1. Brands mới (idempotent)
  const brandMocAn = await prisma.brand.upsert({
    where: { slug: 'moc-an-workshop' },
    update: {},
    create: {
      name: 'Mộc An Workshop',
      slug: 'moc-an-workshop',
      description: 'Nội thất gỗ tự nhiên & mây tre thủ công đương đại',
    },
  });
  const brandHygge = await prisma.brand.upsert({
    where: { slug: 'hygge-living' },
    update: {},
    create: {
      name: 'Hygge Living',
      slug: 'hygge-living',
      description: 'Thiết kế nội thất Bắc Âu ấm cúng cho căn hộ hiện đại',
    },
  });

  // 2. Styles mới (idempotent)
  const styleWabiSabi = await prisma.style.upsert({
    where: { slug: 'wabi-sabi' },
    update: {},
    create: {
      name: 'Wabi-Sabi',
      slug: 'wabi-sabi',
      description: 'Tôn vinh vẻ đẹp mộc mạc, vật liệu thô tự nhiên và đường cong hữu cơ.',
      image: 'https://images.pexels.com/photos/5824901/pexels-photo-5824901.jpeg?auto=compress&cs=tinysrgb&w=900',
    },
  });
  const styleMidCentury = await prisma.style.upsert({
    where: { slug: 'mid-century-modern' },
    update: {},
    create: {
      name: 'Mid-Century Modern',
      slug: 'mid-century-modern',
      description: 'Chân gỗ vát thanh thoát, gỗ óc chó trầm ấm và tỷ lệ cân đối.',
      image: 'https://images.pexels.com/photos/12277013/pexels-photo-12277013.jpeg?auto=compress&cs=tinysrgb&w=900',
    },
  });

  // Lookup existing categories, brands, styles
  const [categories, brands, styles, existingSkusRows] = await Promise.all([
    prisma.category.findMany(),
    prisma.brand.findMany(),
    prisma.style.findMany(),
    prisma.productVariant.findMany({ select: { sku: true } }),
  ]);

  const catBySlug = new Map(categories.map((c) => [c.slug, c.id]));
  const brandBySlug = new Map(brands.map((b) => [b.slug, b.id]));
  const styleBySlug = new Map(styles.map((s) => [s.slug, s.id]));
  const usedSkus = new Set(existingSkusRows.map((v) => v.sku));

  const allocateSku = (prefix: string): string => {
    let candidate = prefix;
    let counter = 2;
    while (usedSkus.has(candidate)) {
      candidate = `${prefix}-${counter}`;
      counter += 1;
    }
    usedSkus.add(candidate);
    return candidate;
  };

  // 3. Nâng cấp toàn bộ sản phẩm hiện có lên tối thiểu 3-4 mẫu mã (variants) và 3 ảnh
  const allProducts = await prisma.product.findMany({
    include: {
      category: true,
      variants: { orderBy: { id: 'asc' } },
      images: { orderBy: [{ isPrimary: 'desc' }, { sortOrder: 'asc' }] },
    },
    orderBy: { id: 'asc' },
  });

  let addedVariantsCount = 0;
  let addedImagesCount = 0;

  for (let pIdx = 0; pIdx < allProducts.length; pIdx += 1) {
    const product = allProducts[pIdx];
    const group = resolveProductGroup(product.slug, product.name, product.category.slug);
    const baseVariant = product.variants[0];
    if (!baseVariant) continue;

    // Đích 3 hoặc 4 biến thể (xen kẽ để bộ lọc phong phú, đảm bảo tối thiểu 3)
    const targetVariantCount = pIdx % 2 === 0 ? 4 : 3;
    const currentVariants = [...product.variants];

    if (currentVariants.length < targetVariantCount) {
      const presetList =
        group === 'sofa' || group === 'armchair' || group === 'diningChair' || group === 'officeChair'
          ? UPHOLSTERY_PRESETS
          : group === 'lamp' || group === 'decor' || group === 'rug'
            ? DECOR_LAMP_PRESETS
            : WOOD_CASEGOOD_PRESETS;

      const existingColors = new Set(
        currentVariants.map((v) => (v.color || '').trim().toLowerCase())
      );

      let need = targetVariantCount - currentVariants.length;
      const basePrice = Number(baseVariant.price);
      const baseW = baseVariant.widthCm ? Number(baseVariant.widthCm) : null;
      const baseD = baseVariant.depthCm ? Number(baseVariant.depthCm) : null;
      const baseH = baseVariant.heightCm ? Number(baseVariant.heightCm) : null;

      let step = 1;
      for (const preset of presetList) {
        if (need <= 0) break;
        if (existingColors.has(preset.color.toLowerCase())) continue;

        const nextPrice = roundVnd(basePrice * preset.priceMultiplier);
        const hasDiscount = step % 2 === 1;
        const nextOriginal = hasDiscount ? roundVnd(nextPrice * 1.12) : null;
        const nextSku = allocateSku(`${baseVariant.sku}-${preset.suffix}`);

        const createdVar = await prisma.productVariant.create({
          data: {
            productId: product.id,
            sku: nextSku,
            color: preset.color,
            colorHex: preset.colorHex,
            material: preset.material,
            widthCm: baseW ? Math.round(baseW * preset.widthScale) : null,
            depthCm: baseD,
            heightCm: baseH,
            price: nextPrice,
            originalPrice: nextOriginal,
            stockQuantity: 6 + ((pIdx + step * 3) % 12),
            minStockLevel: 3,
            isActive: true,
          },
        });

        currentVariants.push(createdVar);
        existingColors.add(preset.color.toLowerCase());
        addedVariantsCount += 1;
        step += 1;
        need -= 1;

        if (adminUser) {
          await prisma.inventoryTransaction.create({
            data: {
              variantId: createdVar.id,
              userId: adminUser.id,
              transactionType: 'IMPORT',
              quantity: createdVar.stockQuantity,
              stockBefore: 0,
              stockAfter: createdVar.stockQuantity,
              referenceType: 'SEED_EXPAND_VARIANTS',
              reason: `Bổ sung mẫu mã biến thể ${preset.color} cho ${product.name}`,
            },
          });
        }
      }
    }

    // Bổ sung ảnh đạt ít nhất 3 ảnh / sản phẩm (gắn variantId tương ứng để đổi ảnh khi chọn biến thể)
    const targetImageCount = Math.max(3, Math.min(currentVariants.length, 4));
    const existingUrls = new Set(product.images.map((im) => im.imageUrl));
    const pool = IMAGE_POOLS[group];

    let imgNeed = targetImageCount - product.images.length;
    let sortCursor = product.images.length;

    if (imgNeed > 0) {
      for (let idx = 0; idx < pool.length && imgNeed > 0; idx += 1) {
        const candidateUrl = pool[(pIdx + idx) % pool.length];
        if (existingUrls.has(candidateUrl)) continue;

        const linkedVariant = currentVariants[sortCursor % currentVariants.length];
        await prisma.productImage.create({
          data: {
            productId: product.id,
            variantId: linkedVariant?.id ?? null,
            imageUrl: candidateUrl,
            isPrimary: false,
            sortOrder: sortCursor,
          },
        });
        existingUrls.add(candidateUrl);
        sortCursor += 1;
        imgNeed -= 1;
        addedImagesCount += 1;
      }
    }
  }

  // 4. Thêm 24 sản phẩm mới hoàn toàn đa dạng chủng loại (3-4 mẫu + 3-4 ảnh mỗi sản phẩm)
  const subSofa = catBySlug.get('sofa')!;
  const subCoffee = catBySlug.get('ban-tra-ke-tivi')!;
  const subBed = catBySlug.get('giuong-ngu')!;
  const subDining = catBySlug.get('ban-ghe-an')!;
  const subDesk = catBySlug.get('ban-lam-viec-ke-sach')!;
  const catDecor = catBySlug.get('den-va-trang-tri')!;

  const bNordic = brandBySlug.get('nordic-craft')!;
  const bKanso = brandBySlug.get('kanso-studio')!;
  const bAtelier = brandBySlug.get('atelier-home')!;

  const sScandi = styleBySlug.get('scandinavian')!;
  const sJapandi = styleBySlug.get('japandi')!;
  const sMinimal = styleBySlug.get('minimalism')!;
  const sModern = styleBySlug.get('modern')!;

  const newProducts = [
    // === 1. PHÒNG KHÁCH - SOFA & GHẾ THƯ GIÃN (4 mẫu mới) ===
    {
      name: 'Sofa Góc Chữ U Gia Đình Nordic Grande',
      slug: 'sofa-goc-chu-u-nordic-grande',
      categoryId: subSofa,
      brandId: brandHygge.id,
      warrantyMonths: 36,
      isFeatured: true,
      description: 'Thiết kế chữ U bề thế cho phòng khách rộng từ 28m2, đệm mút 3 lớp siêu êm cùng chân gỗ sồi chịu lực.',
      specifications: { Khung: 'Gỗ sồi tự nhiên kết hợp lò xo túi độc lập', 'Sức chứa': '5 – 6 người lớn' },
      styleIds: [sScandi, sModern],
      images: [
        IMAGE_POOLS.sofa[1],
        IMAGE_POOLS.sofa[3],
        IMAGE_POOLS.sofa[5],
        IMAGE_POOLS.sofa[0],
      ],
      variants: [
        { sku: 'SF-GRD-GR-320', color: 'Xám Lông Chuột', colorHex: '#84888A', material: 'Vải Nỉ Linen', widthCm: 320, depthCm: 165, heightCm: 82, price: 29900000, originalPrice: 33500000, stockQuantity: 5, minStockLevel: 2 },
        { sku: 'SF-GRD-IV-320', color: 'Trắng Kem', colorHex: '#EDE7DB', material: 'Vải Bouclé', widthCm: 320, depthCm: 165, heightCm: 82, price: 31200000, originalPrice: 34500000, stockQuantity: 4, minStockLevel: 2 },
        { sku: 'SF-GRD-OL-340', color: 'Xanh Rêu Trầm', colorHex: '#4E5D4E', material: 'Nhung Lì', widthCm: 340, depthCm: 170, heightCm: 82, price: 32500000, originalPrice: null, stockQuantity: 4, minStockLevel: 2 },
        { sku: 'SF-GRD-BR-340', color: 'Nâu Da Bò', colorHex: '#935938', material: 'Da Microfiber', widthCm: 340, depthCm: 170, heightCm: 82, price: 34900000, originalPrice: 38900000, stockQuantity: 3, minStockLevel: 2 },
      ],
    },
    {
      name: 'Sofa Đôi Nhỏ Gọn Căn Hộ Studio Mochi',
      slug: 'sofa-doi-studio-mochi',
      categoryId: subSofa,
      brandId: bKanso,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Kiểu dáng bo tròn đáng yêu tối ưu cho căn hộ studio và phòng ngủ đọc sách, vỏ bọc chống thấm nhẹ.',
      specifications: { 'Kích thước gọn': 'Dài 155–175 cm', 'Chất liệu': 'Vải Bouclé / Vải Bố thoáng khí' },
      styleIds: [sJapandi, sMinimal],
      images: [
        IMAGE_POOLS.sofa[7],
        IMAGE_POOLS.sofa[10],
        IMAGE_POOLS.sofa[12],
      ],
      variants: [
        { sku: 'SF-MOC-BE-155', color: 'Be Sữa', colorHex: '#E8DFD1', material: 'Vải Bouclé', widthCm: 155, depthCm: 82, heightCm: 76, price: 11200000, originalPrice: 12800000, stockQuantity: 10, minStockLevel: 3 },
        { sku: 'SF-MOC-SG-155', color: 'Xanh Bơ Dịu', colorHex: '#8E9C84', material: 'Vải Nỉ Mịn', widthCm: 155, depthCm: 82, heightCm: 76, price: 10900000, originalPrice: null, stockQuantity: 8, minStockLevel: 3 },
        { sku: 'SF-MOC-GR-175', color: 'Xám Đá', colorHex: '#7A7D7E', material: 'Vải Bố', widthCm: 175, depthCm: 85, heightCm: 76, price: 12400000, originalPrice: 13800000, stockQuantity: 7, minStockLevel: 3 },
      ],
    },
    {
      name: 'Ghế Bành Đọc Sách Bọc Nỉ Kèm Đôn Gác Chân Hygge',
      slug: 'ghe-banh-kem-don-hygge',
      categoryId: subSofa,
      brandId: brandHygge.id,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Bộ ghế bành kèm đôn kê chân công thái học ôm lưng hoàn hảo cho góc chill, uống trà hoặc đọc sách cuối ngày.',
      specifications: { 'Bộ sản phẩm': '1 ghế bành + 1 đôn kê chân đồng bộ', 'Khung': 'Gỗ sồi uốn cong' },
      styleIds: [sScandi, styleMidCentury.id],
      images: [
        IMAGE_POOLS.armchair[1],
        IMAGE_POOLS.armchair[0],
        IMAGE_POOLS.armchair[2],
        IMAGE_POOLS.armchair[4],
      ],
      variants: [
        { sku: 'AC-HYG-YL-78', color: 'Vàng Mù Tạt', colorHex: '#C99B3B', material: 'Nỉ Len', widthCm: 78, depthCm: 86, heightCm: 96, price: 8900000, originalPrice: 9900000, stockQuantity: 9, minStockLevel: 3 },
        { sku: 'AC-HYG-IV-78', color: 'Trắng Kem', colorHex: '#EDE6DA', material: 'Vải Bouclé', widthCm: 78, depthCm: 86, heightCm: 96, price: 9200000, originalPrice: null, stockQuantity: 7, minStockLevel: 3 },
        { sku: 'AC-HYG-OL-82', color: 'Xanh Rêu', colorHex: '#4E5D4E', material: 'Nhung Lì', widthCm: 82, depthCm: 88, heightCm: 96, price: 9400000, originalPrice: 10500000, stockQuantity: 6, minStockLevel: 3 },
        { sku: 'AC-HYG-BR-82', color: 'Nâu Cognac', colorHex: '#9A5B37', material: 'Da Lộn Microfiber', widthCm: 82, depthCm: 88, heightCm: 96, price: 10200000, originalPrice: null, stockQuantity: 5, minStockLevel: 3 },
      ],
    },
    {
      name: 'Ghế Băng Chờ Lối Vào Gỗ Sồi & Mây Rattan',
      slug: 'ghe-bang-loi-vao-rattan-bench',
      categoryId: subSofa,
      brandId: brandMocAn.id,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Ghế băng đa năng đặt tiền sảnh thay giày, cuối giường ngủ hoặc làm ghế băng bàn ăn phong cách nhiệt đới tối giản.',
      specifications: { Khung: 'Gỗ sồi đặc tẩm sấy', 'Mặt ngồi': 'Đan mây tự nhiên thoáng khí' },
      styleIds: [styleWabiSabi.id, sJapandi],
      images: [
        IMAGE_POOLS.armchair[4],
        IMAGE_POOLS.armchair[6],
        IMAGE_POOLS.armchair[3],
      ],
      variants: [
        { sku: 'BN-RAT-OA-120', color: 'Sồi & Mây Kem', colorHex: '#D5B88E', material: 'Gỗ sồi & Mây', widthCm: 120, depthCm: 42, heightCm: 45, price: 4350000, originalPrice: 4900000, stockQuantity: 12, minStockLevel: 4 },
        { sku: 'BN-RAT-WA-140', color: 'Óc Chó & Mây', colorHex: '#7A5942', material: 'Gỗ óc chó & Mây', widthCm: 140, depthCm: 42, heightCm: 45, price: 4950000, originalPrice: null, stockQuantity: 9, minStockLevel: 4 },
        { sku: 'BN-RAT-BK-140', color: 'Đen Charcoal', colorHex: '#2F3132', material: 'Gỗ tần bì & Mây', widthCm: 140, depthCm: 42, heightCm: 45, price: 4750000, originalPrice: 5250000, stockQuantity: 8, minStockLevel: 4 },
      ],
    },

    // === 2. PHÒNG KHÁCH - BÀN TRÀ & KỆ TIVI (4 mẫu mới) ===
    {
      name: 'Bàn Trà Đám Mây Bất Đối Xứng Cloud Organic',
      slug: 'ban-tra-dam-may-cloud-organic',
      categoryId: subCoffee,
      brandId: bKanso,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Mặt bàn uốn lượn hữu cơ mềm mại giúp không gian phòng khách trở nên nghệ thuật và an toàn không góc nhọn.',
      specifications: { 'Bề mặt': 'Sơn phủ Inchem 5 lớp chống ố trà cà phê', 'Chân bàn': '3 trụ gỗ khối tiện tròn' },
      styleIds: [styleWabiSabi.id, sMinimal],
      images: [
        IMAGE_POOLS.coffeeTable[1],
        IMAGE_POOLS.coffeeTable[0],
        IMAGE_POOLS.coffeeTable[2],
        IMAGE_POOLS.coffeeTable[5],
      ],
      variants: [
        { sku: 'CT-CLD-IV-110', color: 'Trắng Kem Mờ', colorHex: '#F0EAE0', material: 'Gỗ MDF lõi xanh sơn mờ', widthCm: 110, depthCm: 68, heightCm: 36, price: 3900000, originalPrice: 4500000, stockQuantity: 14, minStockLevel: 4 },
        { sku: 'CT-CLD-OA-110', color: 'Vàng Sồi', colorHex: '#C9A87C', material: 'Gỗ sồi veneer', widthCm: 110, depthCm: 68, heightCm: 36, price: 4400000, originalPrice: null, stockQuantity: 10, minStockLevel: 4 },
        { sku: 'CT-CLD-WA-130', color: 'Nâu Óc Chó', colorHex: '#6B4F3B', material: 'Gỗ óc chó tự nhiên', widthCm: 130, depthCm: 76, heightCm: 36, price: 5400000, originalPrice: 5950000, stockQuantity: 7, minStockLevel: 3 },
        { sku: 'CT-CLD-TR-130', color: 'Đá Travertine Kem', colorHex: '#DDD1BE', material: 'Mặt đá nhân tạo', widthCm: 130, depthCm: 76, heightCm: 36, price: 6200000, originalPrice: null, stockQuantity: 6, minStockLevel: 3 },
      ],
    },
    {
      name: 'Bàn Góc Sofa Khối Trụ Gỗ Tiện Pillar',
      slug: 'ban-goc-sofa-khoi-tru-pillar',
      categoryId: subCoffee,
      brandId: brandMocAn.id,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Bàn cạnh sofa nhỏ gọn đường kính 45cm, tiện đặt ly cà phê, đèn bàn hoặc sách đọc bên tay vịn sofa.',
      specifications: { 'Kết cấu': 'Gỗ nguyên khối ghép mộng chuẩn xác', 'Tải trọng': '35 kg' },
      styleIds: [styleWabiSabi.id, sScandi],
      images: [
        IMAGE_POOLS.coffeeTable[4],
        IMAGE_POOLS.coffeeTable[3],
        IMAGE_POOLS.coffeeTable[2],
      ],
      variants: [
        { sku: 'ST-PIL-OA-45', color: 'Sồi Tự Nhiên', colorHex: '#C9A87C', material: 'Gỗ sồi nguyên khối', widthCm: 45, depthCm: 45, heightCm: 52, price: 2450000, originalPrice: 2800000, stockQuantity: 18, minStockLevel: 5 },
        { sku: 'ST-PIL-WA-45', color: 'Óc Chó Sẫm', colorHex: '#5E4332', material: 'Gỗ óc chó nguyên khối', widthCm: 45, depthCm: 45, heightCm: 52, price: 2850000, originalPrice: null, stockQuantity: 14, minStockLevel: 5 },
        { sku: 'ST-PIL-BK-50', color: 'Đen Cháy', colorHex: '#2B2C2E', material: 'Gỗ tần bì nhuộm', widthCm: 50, depthCm: 50, heightCm: 54, price: 2750000, originalPrice: 3100000, stockQuantity: 11, minStockLevel: 4 },
      ],
    },
    {
      name: 'Kệ Tivi Gỗ Tần Bì Cánh Nan Trượt Japandi Kyoto',
      slug: 'ke-tivi-nan-truot-japandi-kyoto',
      categoryId: subCoffee,
      brandId: bKanso,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Cửa trượt nan dọc cho phép tín hiệu remote xuyên qua mượt mà khi đóng cửa, tối ưu thẩm mỹ tối giản cho phòng khách.',
      specifications: { 'Phù hợp TV': '50 – 85 inch', 'Cơ chế': 'Ray trượt gỗ êm không kẹt' },
      styleIds: [sJapandi, styleMidCentury.id],
      images: [
        IMAGE_POOLS.tvStand[1],
        IMAGE_POOLS.tvStand[0],
        IMAGE_POOLS.tvStand[2],
        IMAGE_POOLS.tvStand[3],
      ],
      variants: [
        { sku: 'TV-KYO-TB-180', color: 'Tần Bì Sáng', colorHex: '#DCC39F', material: 'Gỗ tần bì tự nhiên', widthCm: 180, depthCm: 42, heightCm: 48, price: 9600000, originalPrice: 10800000, stockQuantity: 8, minStockLevel: 3 },
        { sku: 'TV-KYO-OA-180', color: 'Vàng Sồi', colorHex: '#C8A679', material: 'Gỗ sồi Mỹ', widthCm: 180, depthCm: 42, heightCm: 48, price: 10400000, originalPrice: null, stockQuantity: 7, minStockLevel: 3 },
        { sku: 'TV-KYO-WA-200', color: 'Nâu Óc Chó', colorHex: '#684B39', material: 'Gỗ óc chó', widthCm: 200, depthCm: 44, heightCm: 48, price: 12200000, originalPrice: 13500000, stockQuantity: 5, minStockLevel: 2 },
        { sku: 'TV-KYO-BK-220', color: 'Đen Charcoal', colorHex: '#2F3132', material: 'Gỗ sồi nhuộm', widthCm: 220, depthCm: 44, heightCm: 48, price: 12900000, originalPrice: null, stockQuantity: 4, minStockLevel: 2 },
      ],
    },
    {
      name: 'Tủ Rượu & Quầy Bar Mini Phòng Khách Vino',
      slug: 'tu-ruou-quay-bar-mini-vino',
      categoryId: subCoffee,
      brandId: bAtelier,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Tủ credenza đa năng tích hợp giá treo ly ngược, khay chia chai vang 12 ô và ngăn kéo phụ kiện pha chế.',
      specifications: { 'Sức chứa': '12 chai vang + 12 ly thủy tinh', 'Chân tủ': 'Kim loại mạ đồng / gỗ sồi' },
      styleIds: [sModern, styleMidCentury.id],
      images: [
        IMAGE_POOLS.tvStand[5],
        IMAGE_POOLS.tvStand[6],
        IMAGE_POOLS.tvStand[3],
      ],
      variants: [
        { sku: 'WC-VIN-WA-120', color: 'Óc Chó Cổ Điển', colorHex: '#674A38', material: 'Gỗ óc chó & Kính mờ', widthCm: 120, depthCm: 45, heightCm: 95, price: 11800000, originalPrice: 13200000, stockQuantity: 7, minStockLevel: 2 },
        { sku: 'WC-VIN-OA-120', color: 'Vàng Sồi Ấm', colorHex: '#C8A577', material: 'Gỗ sồi & Mây đan', widthCm: 120, depthCm: 45, heightCm: 95, price: 11200000, originalPrice: null, stockQuantity: 8, minStockLevel: 2 },
        { sku: 'WC-VIN-BK-140', color: 'Đen & Đồng Xước', colorHex: '#2E3033', material: 'Gỗ sơn mờ & Đồng', widthCm: 140, depthCm: 45, heightCm: 95, price: 12900000, originalPrice: 14400000, stockQuantity: 5, minStockLevel: 2 },
      ],
    },

    // === 3. PHÒNG NGỦ (4 mẫu mới) ===
    {
      name: 'Giường Ngủ Gỗ Óc Chó Nguyên Khối Mid-Century',
      slug: 'giuong-ngu-go-oc-cho-mid-century',
      categoryId: subBed,
      brandId: brandMocAn.id,
      warrantyMonths: 36,
      isFeatured: true,
      description: 'Giường ngủ chân vát đặc trưng thập niên 60 với nan giường gỗ nguyên thanh chịu lực cực tốt, không kêu cót két.',
      specifications: { 'Vật liệu': 'Gỗ óc chó / gỗ sồi Bắc Mỹ nhập khẩu', 'Khoảng sáng gầm': '18 cm thuận tiện robot hút bụi' },
      styleIds: [styleMidCentury.id, sModern],
      images: [
        IMAGE_POOLS.bed[1],
        IMAGE_POOLS.bed[0],
        IMAGE_POOLS.bed[2],
        IMAGE_POOLS.bed[4],
      ],
      variants: [
        { sku: 'BD-MCM-WA-160', color: 'Nâu Óc Chó', colorHex: '#684B39', material: 'Gỗ óc chó', widthCm: 168, depthCm: 212, heightCm: 98, price: 17900000, originalPrice: 19900000, stockQuantity: 6, minStockLevel: 2 },
        { sku: 'BD-MCM-WA-180', color: 'Nâu Óc Chó', colorHex: '#684B39', material: 'Gỗ óc chó', widthCm: 188, depthCm: 212, heightCm: 98, price: 19500000, originalPrice: null, stockQuantity: 7, minStockLevel: 2 },
        { sku: 'BD-MCM-OA-180', color: 'Vàng Sồi', colorHex: '#C8A577', material: 'Gỗ sồi Bắc Âu', widthCm: 188, depthCm: 212, heightCm: 98, price: 16800000, originalPrice: 18500000, stockQuantity: 8, minStockLevel: 2 },
        { sku: 'BD-MCM-WA-200', color: 'Óc Chó King Size', colorHex: '#5A3E2E', material: 'Gỗ óc chó', widthCm: 208, depthCm: 212, heightCm: 98, price: 21900000, originalPrice: null, stockQuantity: 4, minStockLevel: 2 },
      ],
    },
    {
      name: 'Giường Tầng Gỗ Thông An Toàn Cho Gia Đình KidsNest',
      slug: 'giuong-tang-go-thong-kidsnest',
      categoryId: subBed,
      brandId: brandHygge.id,
      warrantyMonths: 36,
      isFeatured: false,
      description: 'Giải pháp tiết kiệm diện tích cho phòng hai bé, lan can tầng trên cao 38 cm và cầu thang hộp có ngăn kéo chứa đồ.',
      specifications: { 'Chất liệu': 'Gỗ thông New Zealand không mùi độc hại', 'Tải trọng mỗi tầng': '150 kg' },
      styleIds: [sScandi, sMinimal],
      images: [
        IMAGE_POOLS.bed[3],
        IMAGE_POOLS.bed[5],
        IMAGE_POOLS.bed[1],
      ],
      variants: [
        { sku: 'BK-KID-NA-120', color: 'Gỗ Thông Tự Nhiên', colorHex: '#DFC39B', material: 'Gỗ thông tự nhiên', widthCm: 132, depthCm: 206, heightCm: 168, price: 14500000, originalPrice: 16200000, stockQuantity: 6, minStockLevel: 2 },
        { sku: 'BK-KID-WH-120', color: 'Trắng Kem Bắc Âu', colorHex: '#F2EDE4', material: 'Gỗ thông sơn nước', widthCm: 132, depthCm: 206, heightCm: 168, price: 15200000, originalPrice: null, stockQuantity: 5, minStockLevel: 2 },
        { sku: 'BK-KID-SG-140', color: 'Thông & Xanh Xô Thơm', colorHex: '#8E9E89', material: 'Gỗ thông phối màu', widthCm: 152, depthCm: 206, heightCm: 168, price: 16400000, originalPrice: 17900000, stockQuantity: 4, minStockLevel: 2 },
      ],
    },
    {
      name: 'Tủ Giày Thông Minh Cánh Lật Kèm Ghế Ngồi Entry',
      slug: 'tu-giay-thong-minh-kem-ghe-entry',
      categoryId: subBed,
      brandId: bNordic,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Thiết kế mỏng chỉ 28–32 cm giúp tối ưu hành lang chung cư, sức chứa 18–24 đôi giày cùng đệm ngồi êm ái bên cạnh.',
      specifications: { 'Sức chứa': '18 – 24 đôi giày', 'Tính năng': 'Khe thông gió chống ẩm mốc mặt sau' },
      styleIds: [sMinimal, sScandi],
      images: [
        IMAGE_POOLS.wardrobe[1],
        IMAGE_POOLS.wardrobe[3],
        IMAGE_POOLS.wardrobe[4],
        IMAGE_POOLS.wardrobe[0],
      ],
      variants: [
        { sku: 'SC-ENT-WH-100', color: 'Trắng & Sồi', colorHex: '#EFEAE1', material: 'Gỗ MDF lõi xanh & Sồi', widthCm: 100, depthCm: 28, heightCm: 105, price: 4600000, originalPrice: 5200000, stockQuantity: 15, minStockLevel: 4 },
        { sku: 'SC-ENT-OA-100', color: 'Vàng Sồi', colorHex: '#C9A87C', material: 'Gỗ sồi công nghiệp cao cấp', widthCm: 100, depthCm: 28, heightCm: 105, price: 4950000, originalPrice: null, stockQuantity: 11, minStockLevel: 4 },
        { sku: 'SC-ENT-WA-120', color: 'Nâu Óc Chó', colorHex: '#6B4F3B', material: 'Veneer óc chó', widthCm: 120, depthCm: 32, heightCm: 105, price: 5600000, originalPrice: 6150000, stockQuantity: 9, minStockLevel: 3 },
        { sku: 'SC-ENT-BM-120', color: 'Tre Ép Tự Nhiên', colorHex: '#D1B383', material: 'Gỗ tre ép chống ẩm', widthCm: 120, depthCm: 32, heightCm: 105, price: 5200000, originalPrice: null, stockQuantity: 10, minStockLevel: 3 },
      ],
    },
    {
      name: 'Bàn Trang Điểm Gỗ Sồi Kèm Gương LED Cảm Ứng Lumia',
      slug: 'ban-trang-diem-guong-led-lumia',
      categoryId: subBed,
      brandId: bAtelier,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Tích hợp gương tròn LED 3 chế độ sáng (Trắng/Trung tính/Vàng ấm) và 3 hộc chia ngăn mỹ phẩm lót nhung.',
      specifications: { 'Đèn gương': 'Cảm ứng chạm 3 mức nhiệt màu', 'Phụ kiện': 'Kèm ghế đôn bọc nỉ đồng bộ' },
      styleIds: [sModern, sScandi],
      images: [
        IMAGE_POOLS.nightstand[2],
        IMAGE_POOLS.nightstand[4],
        IMAGE_POOLS.nightstand[0],
      ],
      variants: [
        { sku: 'VT-LUM-IV-90', color: 'Kem & Sồi', colorHex: '#EEE7DC', material: 'Gỗ sồi & Sơn mờ', widthCm: 90, depthCm: 45, heightCm: 132, price: 6900000, originalPrice: 7800000, stockQuantity: 10, minStockLevel: 3 },
        { sku: 'VT-LUM-OA-110', color: 'Vàng Sồi Toàn Phần', colorHex: '#C9A87C', material: 'Gỗ sồi tự nhiên', widthCm: 110, depthCm: 45, heightCm: 132, price: 7600000, originalPrice: null, stockQuantity: 8, minStockLevel: 3 },
        { sku: 'VT-LUM-WA-110', color: 'Óc Chó Sang Trọng', colorHex: '#684B39', material: 'Gỗ óc chó', widthCm: 110, depthCm: 45, heightCm: 132, price: 8200000, originalPrice: 9100000, stockQuantity: 6, minStockLevel: 2 },
      ],
    },

    // === 4. PHÒNG ĂN & BẾP (4 mẫu mới) ===
    {
      name: 'Bàn Ăn Oval Mặt Đá Travertine Tự Nhiên Roma',
      slug: 'ban-an-oval-da-travertine-roma',
      categoryId: subDining,
      brandId: bAtelier,
      warrantyMonths: 36,
      isFeatured: true,
      description: 'Mặt bàn đá Travertine bo oval mềm mại kết hợp chân trụ đôi rãnh dọc tinh xảo, điểm nhấn đẳng cấp cho phòng ăn.',
      specifications: { 'Mặt bàn': 'Đá Travertine tự nhiên phủ chống thấm', 'Sức chứa': '6 – 8 người' },
      styleIds: [sModern, styleWabiSabi.id],
      images: [
        IMAGE_POOLS.diningTable[1],
        IMAGE_POOLS.diningTable[2],
        IMAGE_POOLS.diningTable[0],
        IMAGE_POOLS.diningTable[5],
      ],
      variants: [
        { sku: 'DT-ROM-TR-180', color: 'Đá Travertine Kem', colorHex: '#DDD1BE', material: 'Đá Travertine & Gỗ', widthCm: 180, depthCm: 95, heightCm: 75, price: 18900000, originalPrice: 21500000, stockQuantity: 5, minStockLevel: 2 },
        { sku: 'DT-ROM-TR-220', color: 'Đá Travertine Kem', colorHex: '#DDD1BE', material: 'Đá Travertine & Gỗ', widthCm: 220, depthCm: 100, heightCm: 75, price: 22500000, originalPrice: null, stockQuantity: 4, minStockLevel: 2 },
        { sku: 'DT-ROM-GR-200', color: 'Đá Xám Khói', colorHex: '#969693', material: 'Đá Ceramic & Sồi', widthCm: 200, depthCm: 95, heightCm: 75, price: 19800000, originalPrice: 22000000, stockQuantity: 6, minStockLevel: 2 },
        { sku: 'DT-ROM-WH-200', color: 'Đá Trắng Vân Mây', colorHex: '#F1EFEA', material: 'Đá Thạch Anh & Óc chó', widthCm: 200, depthCm: 95, heightCm: 75, price: 21200000, originalPrice: null, stockQuantity: 4, minStockLevel: 2 },
      ],
    },
    {
      name: 'Bộ Bàn Ăn Gấp Gọn Thông Minh Cho Căn Hộ Nhỏ Folda',
      slug: 'bo-ban-an-gap-gon-thong-minh-folda',
      categoryId: subDining,
      brandId: brandHygge.id,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Hai cánh bàn gập mở linh hoạt từ 40 cm thành 140 cm, bên dưới tích hợp hộc cất gọn 4 ghế xếp tiện lợi.',
      specifications: { 'Khi thu gọn': 'Rộng chỉ 40 cm sát tường', 'Khi mở rộng': 'Ngồi thoải mái 4 – 6 người' },
      styleIds: [sScandi, sMinimal],
      images: [
        IMAGE_POOLS.diningTable[3],
        IMAGE_POOLS.diningTable[4],
        IMAGE_POOLS.diningTable[5],
      ],
      variants: [
        { sku: 'DT-FOL-OA-140', color: 'Vàng Sồi', colorHex: '#C9A87C', material: 'Gỗ cao su & Sồi', widthCm: 140, depthCm: 80, heightCm: 75, price: 6800000, originalPrice: 7600000, stockQuantity: 12, minStockLevel: 3 },
        { sku: 'DT-FOL-WH-140', color: 'Trắng & Gỗ Tự Nhiên', colorHex: '#EFEAE1', material: 'Gỗ tần bì sơn trắng', widthCm: 140, depthCm: 80, heightCm: 75, price: 6950000, originalPrice: null, stockQuantity: 9, minStockLevel: 3 },
        { sku: 'DT-FOL-WA-150', color: 'Nâu Óc Chó', colorHex: '#684B39', material: 'Gỗ óc chó veneer', widthCm: 150, depthCm: 85, heightCm: 75, price: 7500000, originalPrice: 8300000, stockQuantity: 7, minStockLevel: 3 },
      ],
    },
    {
      name: 'Ghế Ăn Bọc Da PU Khung Gỗ Uốn Cong Vienna',
      slug: 'ghe-an-boc-da-uon-cong-vienna',
      categoryId: subDining,
      brandId: brandMocAn.id,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Lưng tựa gỗ uốn hơi cong nâng đỡ cột sống kết hợp đệm ngồi bọc da PU dễ lau vết thức ăn.',
      specifications: { 'Chiều cao mặt ngồi': '46 cm chuẩn bàn ăn Việt Nam', 'Trọng lượng': '5.8 kg' },
      styleIds: [styleMidCentury.id, sModern],
      images: [
        IMAGE_POOLS.diningChair[1],
        IMAGE_POOLS.diningChair[0],
        IMAGE_POOLS.diningChair[2],
        IMAGE_POOLS.diningChair[4],
      ],
      variants: [
        { sku: 'DC-VIE-BR-48', color: 'Nâu Cognac', colorHex: '#9A5B37', material: 'Gỗ tần bì & Da PU', widthCm: 48, depthCm: 52, heightCm: 79, price: 2250000, originalPrice: 2550000, stockQuantity: 24, minStockLevel: 6 },
        { sku: 'DC-VIE-BK-48', color: 'Đen Charcoal', colorHex: '#2F3132', material: 'Gỗ tần bì & Da PU', widthCm: 48, depthCm: 52, heightCm: 79, price: 2250000, originalPrice: null, stockQuantity: 20, minStockLevel: 6 },
        { sku: 'DC-VIE-BE-48', color: 'Kem Sữa', colorHex: '#E8DFD1', material: 'Gỗ sồi & Vải nỉ', widthCm: 48, depthCm: 52, heightCm: 79, price: 2150000, originalPrice: 2450000, stockQuantity: 18, minStockLevel: 6 },
        { sku: 'DC-VIE-OL-48', color: 'Xanh Rêu', colorHex: '#4F5D4E', material: 'Gỗ sồi & Da Microfiber', widthCm: 48, depthCm: 52, heightCm: 79, price: 2450000, originalPrice: null, stockQuantity: 16, minStockLevel: 6 },
      ],
    },
    {
      name: 'Đảo Bếp Di Động Mặt Gỗ Sồi Có Bánh Xe ChefCart',
      slug: 'dao-bep-di-dong-go-soi-chefcart',
      categoryId: subDining,
      brandId: bNordic,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Mở rộng tức thì không gian sơ chế và quầy ăn nhanh với mặt bàn gỗ sồi nguyên thanh dày 3.5 cm, có khóa bánh xe chịu lực.',
      specifications: { 'Lưu trữ': '2 ngăn kéo dao thìa + 2 tầng kệ rổ + giá treo khăn', 'Bánh xe': 'Xoay 360° có khóa phanh' },
      styleIds: [sScandi, sModern],
      images: [
        IMAGE_POOLS.diningTable[7],
        IMAGE_POOLS.diningTable[8],
        IMAGE_POOLS.diningTable[9],
      ],
      variants: [
        { sku: 'KI-CHF-WH-115', color: 'Trắng & Mặt Sồi', colorHex: '#EFEAE1', material: 'Gỗ sồi & Sơn trắng', widthCm: 115, depthCm: 65, heightCm: 90, price: 8900000, originalPrice: 9900000, stockQuantity: 9, minStockLevel: 3 },
        { sku: 'KI-CHF-OA-115', color: 'Gỗ Sồi Toàn Phần', colorHex: '#C9A87C', material: 'Gỗ sồi tự nhiên', widthCm: 115, depthCm: 65, heightCm: 90, price: 9600000, originalPrice: null, stockQuantity: 7, minStockLevel: 3 },
        { sku: 'KI-CHF-SG-135', color: 'Xanh Xô Thơm & Đá', colorHex: '#7E8E79', material: 'Đá nhân tạo & Gỗ sồi', widthCm: 135, depthCm: 70, heightCm: 90, price: 11400000, originalPrice: 12600000, stockQuantity: 5, minStockLevel: 2 },
      ],
    },

    // === 5. PHÒNG LÀM VIỆC & KỆ SÁCH (4 mẫu mới) ===
    {
      name: 'Bàn Làm Việc Giám Đốc Gỗ Óc Chó Kèm Tủ Phụ Director',
      slug: 'ban-lam-viec-giam-doc-director',
      categoryId: subDesk,
      brandId: brandMocAn.id,
      warrantyMonths: 36,
      isFeatured: true,
      description: 'Bàn lãnh đạo bề thế với hộc tủ bên có khóa số bảo mật và hộp âm bàn giấu gọn toàn bộ dây nguồn.',
      specifications: { 'Chất liệu': 'Gỗ óc chó / gỗ sồi phủ sơn lau dầu', 'Phụ kiện': 'Hộp điện âm bàn 2 ổ cắm + USB' },
      styleIds: [sModern, styleMidCentury.id],
      images: [
        IMAGE_POOLS.desk[1],
        IMAGE_POOLS.desk[0],
        IMAGE_POOLS.desk[2],
        IMAGE_POOLS.desk[3],
      ],
      variants: [
        { sku: 'DK-DIR-WA-180', color: 'Nâu Óc Chó', colorHex: '#684B39', material: 'Gỗ óc chó', widthCm: 180, depthCm: 80, heightCm: 75, price: 15800000, originalPrice: 17500000, stockQuantity: 6, minStockLevel: 2 },
        { sku: 'DK-DIR-WA-200', color: 'Nâu Óc Chó Lớn', colorHex: '#5B3F2E', material: 'Gỗ óc chó', widthCm: 200, depthCm: 85, heightCm: 75, price: 17900000, originalPrice: null, stockQuantity: 5, minStockLevel: 2 },
        { sku: 'DK-DIR-OA-180', color: 'Vàng Sồi', colorHex: '#C9A87C', material: 'Gỗ sồi Bắc Mỹ', widthCm: 180, depthCm: 80, heightCm: 75, price: 14500000, originalPrice: 16000000, stockQuantity: 7, minStockLevel: 2 },
        { sku: 'DK-DIR-BK-200', color: 'Đen Charcoal', colorHex: '#2F3132', material: 'Gỗ sồi nhuộm & Thép', widthCm: 200, depthCm: 85, heightCm: 75, price: 16900000, originalPrice: null, stockQuantity: 4, minStockLevel: 2 },
      ],
    },
    {
      name: 'Bàn Học Sinh Chống Gù Nghiêng Mặt Bàn SmartStudy',
      slug: 'ban-hoc-sinh-chong-gu-smartstudy',
      categoryId: subDesk,
      brandId: brandHygge.id,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Điều chỉnh độ cao chân từ 54–76 cm theo vóc dáng trẻ từ 5–16 tuổi, mặt bàn nghiêng 0–40° chống cận thị và gù lưng.',
      specifications: { 'Góc nghiêng mặt bàn': '0° (viết) / 15° (đọc) / 40° (vẽ)', 'Chất liệu': 'Gỗ thông phủ Formica chống lóa' },
      styleIds: [sScandi, sMinimal],
      images: [
        IMAGE_POOLS.desk[0],
        IMAGE_POOLS.desk[3],
        IMAGE_POOLS.desk[4],
      ],
      variants: [
        { sku: 'SD-SMT-NA-110', color: 'Gỗ Thông & Trắng', colorHex: '#DFC7A7', material: 'Gỗ thông & Thép sơn', widthCm: 110, depthCm: 60, heightCm: 72, price: 5400000, originalPrice: 6100000, stockQuantity: 15, minStockLevel: 4 },
        { sku: 'SD-SMT-SG-110', color: 'Xanh Bơ Dịu', colorHex: '#8E9E89', material: 'Gỗ thông & Thép sơn', widthCm: 110, depthCm: 60, heightCm: 72, price: 5600000, originalPrice: null, stockQuantity: 12, minStockLevel: 4 },
        { sku: 'SD-SMT-OA-120', color: 'Vàng Sồi Bản Rộng', colorHex: '#C9A87C', material: 'Gỗ sồi & Thép sơn', widthCm: 120, depthCm: 64, heightCm: 74, price: 6200000, originalPrice: 6900000, stockQuantity: 9, minStockLevel: 3 },
      ],
    },
    {
      name: 'Kệ Sách Treo Tường Module Tổ Ong HexaShelf',
      slug: 'ke-sach-treo-tuong-to-ong-hexashelf',
      categoryId: subDesk,
      brandId: bKanso,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Bộ module lục giác ghép tự do theo tường phòng khách hoặc góc học tập, biến sách và cây mini thành tác phẩm trang trí.',
      specifications: { 'Bộ tiêu chuẩn': '4 – 6 ô lục giác kèm tắc kê ẩn', 'Tải trọng mỗi ô': '12 kg' },
      styleIds: [sModern, sMinimal],
      images: [
        IMAGE_POOLS.bookshelf[1],
        IMAGE_POOLS.bookshelf[3],
        IMAGE_POOLS.bookshelf[4],
        IMAGE_POOLS.bookshelf[0],
      ],
      variants: [
        { sku: 'BS-HEX-OA-120', color: 'Vàng Sồi (4 ô)', colorHex: '#C9A87C', material: 'Gỗ sồi tự nhiên', widthCm: 120, depthCm: 24, heightCm: 90, price: 2950000, originalPrice: 3400000, stockQuantity: 16, minStockLevel: 5 },
        { sku: 'BS-HEX-WA-120', color: 'Nâu Óc Chó (4 ô)', colorHex: '#6B4F3B', material: 'Gỗ óc chó', widthCm: 120, depthCm: 24, heightCm: 90, price: 3250000, originalPrice: null, stockQuantity: 14, minStockLevel: 5 },
        { sku: 'BS-HEX-WH-160', color: 'Trắng Kem (6 ô)', colorHex: '#F0EAE0', material: 'Gỗ tần bì sơn mờ', widthCm: 160, depthCm: 24, heightCm: 110, price: 4200000, originalPrice: 4800000, stockQuantity: 10, minStockLevel: 4 },
        { sku: 'BS-HEX-BK-160', color: 'Đen Charcoal (6 ô)', colorHex: '#2E3033', material: 'Gỗ sồi nhuộm', widthCm: 160, depthCm: 24, heightCm: 110, price: 4350000, originalPrice: null, stockQuantity: 8, minStockLevel: 4 },
      ],
    },
    {
      name: 'Ghế Xoay Văn Phòng Lưng Lưới Có Kê Chân RelaxPro',
      slug: 'ghe-xoay-luoi-ke-chan-relaxpro',
      categoryId: subDesk,
      brandId: bAtelier,
      warrantyMonths: 36,
      isFeatured: true,
      description: 'Ngả lưng khóa góc 135° kèm đệm kê chân kéo gọn bên dưới cho phép nghỉ trưa thoải mái ngay tại bàn làm việc.',
      specifications: { 'Piston nâng hạ': 'Class-4 chuẩn BIFMA', 'Tựa đầu': '3D điều chỉnh cao thấp & góc nghiêng' },
      styleIds: [sModern],
      images: [
        IMAGE_POOLS.officeChair[1],
        IMAGE_POOLS.officeChair[0],
        IMAGE_POOLS.officeChair[2],
      ],
      variants: [
        { sku: 'OC-RLX-GR-66', color: 'Xám Ghi Lưới', colorHex: '#7A7D80', material: 'Lưới Matrex & Nhôm đúc', widthCm: 66, depthCm: 66, heightCm: 122, price: 5900000, originalPrice: 6700000, stockQuantity: 12, minStockLevel: 4 },
        { sku: 'OC-RLX-BK-66', color: 'Đen Carbon', colorHex: '#2B2C2E', material: 'Lưới Matrex & Thép', widthCm: 66, depthCm: 66, heightCm: 122, price: 5750000, originalPrice: null, stockQuantity: 14, minStockLevel: 4 },
        { sku: 'OC-RLX-BE-66', color: 'Kem Sữa Sáng', colorHex: '#E5DDD0', material: 'Lưới thoáng khí & Hợp kim', widthCm: 66, depthCm: 66, heightCm: 122, price: 6150000, originalPrice: 6900000, stockQuantity: 8, minStockLevel: 3 },
      ],
    },

    // === 6. ĐÈN & TRANG TRÍ (4 mẫu mới) ===
    {
      name: 'Đèn Chùm Thả Bàn Ăn 3 Chụp Thủy Tinh Hổ Phách Amber',
      slug: 'den-chum-tha-ban-an-thuy-tinh-amber',
      categoryId: catDecor,
      brandId: bAtelier,
      warrantyMonths: 18,
      isFeatured: true,
      description: 'Cụm 3 chao đèn thủy tinh thổi tay ánh hổ phách tạo quầng sáng vàng ấm dịu, tôn vinh món ăn và không gian sum họp.',
      specifications: { 'Chuẩn đui': '3×E27 tặng kèm bóng LED 2700K', 'Dây thả': 'Điều chỉnh dài tối đa 140 cm' },
      styleIds: [sModern, styleMidCentury.id],
      images: [
        IMAGE_POOLS.lamp[3],
        IMAGE_POOLS.lamp[5],
        IMAGE_POOLS.lamp[1],
      ],
      variants: [
        { sku: 'LP-AMB-GD-85', color: 'Hổ Phách & Đồng', colorHex: '#C78A47', material: 'Thủy tinh & Đồng chải', widthCm: 85, depthCm: 25, heightCm: 110, price: 4200000, originalPrice: 4800000, stockQuantity: 12, minStockLevel: 3 },
        { sku: 'LP-AMB-SM-85', color: 'Khói Xám', colorHex: '#6E7275', material: 'Thủy tinh khói & Thép đen', widthCm: 85, depthCm: 25, heightCm: 110, price: 4200000, originalPrice: null, stockQuantity: 10, minStockLevel: 3 },
        { sku: 'LP-AMB-OP-95', color: 'Trắng Sữa Opal', colorHex: '#F3EFE6', material: 'Thủy tinh Opal & Đồng', widthCm: 95, depthCm: 25, heightCm: 110, price: 4650000, originalPrice: 5200000, stockQuantity: 8, minStockLevel: 3 },
      ],
    },
    {
      name: 'Tranh Canvas Trừu Tượng Tối Giản Khung Gỗ Sồi Terra',
      slug: 'bo-3-tranh-canvas-khung-go-soi-terra',
      categoryId: catDecor,
      brandId: brandHygge.id,
      warrantyMonths: 12,
      isFeatured: false,
      description: 'Bộ tranh in vải canvas dày 380gsm mực UV bền màu trên 15 năm, lồng khung nổi gỗ sồi mộc tinh tế.',
      specifications: { 'Chất liệu vải': 'Canvas cotton dệt nổi 380gsm', 'Khung': 'Gỗ sồi bo khe hở 5mm sang trọng' },
      styleIds: [styleWabiSabi.id, sScandi, sMinimal],
      images: [
        IMAGE_POOLS.decor[1],
        IMAGE_POOLS.decor[6],
        IMAGE_POOLS.decor[4],
        IMAGE_POOLS.decor[0],
      ],
      variants: [
        { sku: 'DC-TER-OA-50', color: 'Tông Đất Ấm (50×70×3)', colorHex: '#B6896E', material: 'Canvas & Gỗ sồi', widthCm: 156, depthCm: 3, heightCm: 70, price: 1850000, originalPrice: 2200000, stockQuantity: 20, minStockLevel: 5 },
        { sku: 'DC-TER-WA-60', color: 'Khung Óc Chó (60×80×3)', colorHex: '#684B39', material: 'Canvas & Gỗ óc chó', widthCm: 186, depthCm: 3, heightCm: 80, price: 2350000, originalPrice: null, stockQuantity: 15, minStockLevel: 5 },
        { sku: 'DC-TER-OL-60', color: 'Tông Xanh Rêu (60×80×3)', colorHex: '#5A6B58', material: 'Canvas & Gỗ sồi', widthCm: 186, depthCm: 3, heightCm: 80, price: 2350000, originalPrice: 2700000, stockQuantity: 14, minStockLevel: 5 },
        { sku: 'DC-TER-BK-70', color: 'Đen Tối Giản (70×100×3)', colorHex: '#2E3033', material: 'Canvas & Gỗ sồi nhuộm', widthCm: 216, depthCm: 3, heightCm: 100, price: 2950000, originalPrice: null, stockQuantity: 10, minStockLevel: 4 },
      ],
    },
    {
      name: 'Chậu Cây Cảnh Gốm Terrazzo Kèm Chân Gỗ Sồi Planter',
      slug: 'chau-cay-gom-terrazzo-chan-go-planter',
      categoryId: catDecor,
      brandId: brandMocAn.id,
      warrantyMonths: 12,
      isFeatured: false,
      description: 'Chậu đá mài Terrazzo đúc khuôn kèm chân đôn gỗ sồi nâng cao giúp cây cảnh nội thất nổi bật và sạch sàn.',
      specifications: { 'Đường kính lòng chậu': '28 – 34 cm', 'Phụ kiện': 'Đĩa hứng nước chống tràn đồng bộ' },
      styleIds: [sScandi, styleWabiSabi.id],
      images: [
        IMAGE_POOLS.decor[3],
        IMAGE_POOLS.decor[2],
        IMAGE_POOLS.decor[0],
      ],
      variants: [
        { sku: 'PL-TER-WH-28', color: 'Terrazzo Trắng Kem (Size M)', colorHex: '#EFEAE1', material: 'Đá mài & Gỗ sồi', widthCm: 28, depthCm: 28, heightCm: 52, price: 1150000, originalPrice: 1350000, stockQuantity: 22, minStockLevel: 6 },
        { sku: 'PL-TER-GR-32', color: 'Terrazzo Xám Đá (Size L)', colorHex: '#9A9B99', material: 'Đá mài & Gỗ sồi', widthCm: 32, depthCm: 32, heightCm: 62, price: 1450000, originalPrice: null, stockQuantity: 18, minStockLevel: 6 },
        { sku: 'PL-TER-TR-34', color: 'Đất Nung Hồng Đất (Size L)', colorHex: '#BA7E68', material: 'Gốm nung & Gỗ óc chó', widthCm: 34, depthCm: 34, heightCm: 66, price: 1650000, originalPrice: 1900000, stockQuantity: 14, minStockLevel: 5 },
      ],
    },
    {
      name: 'Đồng Hồ Treo Tường Gỗ Óc Chó Kim Trôi Chrono',
      slug: 'dong-ho-treo-tuong-go-oc-cho-chrono',
      categoryId: catDecor,
      brandId: bKanso,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Bộ máy kim trôi Quartz hoàn toàn im lặng phù hợp cả phòng ngủ, mặt gỗ cắt CNC sắc nét phối kim đồng thanh mảnh.',
      specifications: { 'Bộ máy': 'Quartz Seiko kim trôi không tiếng động', 'Pin': '1×AA sử dụng 12 tháng' },
      styleIds: [sMinimal, styleMidCentury.id],
      images: [
        IMAGE_POOLS.decor[4],
        IMAGE_POOLS.decor[5],
        IMAGE_POOLS.decor[6],
      ],
      variants: [
        { sku: 'CL-CHR-WA-35', color: 'Gỗ Óc Chó (35 cm)', colorHex: '#684B39', material: 'Gỗ óc chó & Đồng', widthCm: 35, depthCm: 4, heightCm: 35, price: 1290000, originalPrice: 1490000, stockQuantity: 25, minStockLevel: 6 },
        { sku: 'CL-CHR-OA-35', color: 'Gỗ Sồi Sáng (35 cm)', colorHex: '#C9A87C', material: 'Gỗ sồi & Thép đen', widthCm: 35, depthCm: 4, heightCm: 35, price: 1190000, originalPrice: null, stockQuantity: 22, minStockLevel: 6 },
        { sku: 'CL-CHR-BK-42', color: 'Đen Charcoal Bản Lớn (42 cm)', colorHex: '#2E3033', material: 'Gỗ tần bì nhuộm & Đồng', widthCm: 42, depthCm: 4, heightCm: 42, price: 1550000, originalPrice: 1790000, stockQuantity: 16, minStockLevel: 5 },
      ],
    },
  ];

  let insertedNewProducts = 0;

  for (const p of newProducts) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) continue;

    // Đảm bảo SKU không trùng
    const safeVariants = p.variants.map((v) => ({
      ...v,
      sku: allocateSku(v.sku),
    }));

    const created = await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        categoryId: p.categoryId,
        brandId: p.brandId,
        description: p.description,
        specifications: p.specifications,
        warrantyMonths: p.warrantyMonths,
        isFeatured: p.isFeatured,
        status: 'ACTIVE',
        productStyles: {
          create: p.styleIds.map((styleId) => ({ styleId })),
        },
        variants: {
          create: safeVariants,
        },
      },
      include: { variants: { orderBy: { id: 'asc' } } },
    });

    // Gắn ảnh lần lượt theo biến thể của sản phẩm
    await prisma.productImage.createMany({
      data: p.images.map((url, idx) => ({
        productId: created.id,
        variantId: created.variants[idx]?.id ?? null,
        imageUrl: url,
        isPrimary: idx === 0,
        sortOrder: idx,
      })),
    });

    if (adminUser) {
      for (const v of created.variants) {
        if (v.stockQuantity > 0) {
          await prisma.inventoryTransaction.create({
            data: {
              variantId: v.id,
              userId: adminUser.id,
              transactionType: 'IMPORT',
              quantity: v.stockQuantity,
              stockBefore: 0,
              stockAfter: v.stockQuantity,
              referenceType: 'SEED_EXPAND_24',
              reason: `Nhập kho sản phẩm mở rộng ${created.name}`,
            },
          });
        }
      }
    }

    insertedNewProducts += 1;
  }

  console.log(
    `Catalog expansion completed: +${addedVariantsCount} variants added to existing products, +${addedImagesCount} images linked, +${insertedNewProducts} new diverse products created.`
  );
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedExpandCatalog(prisma)
    .catch((err) => {
      console.error('Expand catalog seed error:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
