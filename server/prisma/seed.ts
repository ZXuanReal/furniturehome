import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { seedExtra30Products } from './seed-extra-30';
import { seedExpandCatalog } from './seed-expand-catalog';
import { syncVerifiedImages } from './sync-verified-images';
import { seedAccountsAndReviews } from './seed-accounts-reviews';
import { repriceCatalog } from './reprice-catalog';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding FurniHome database...');

  // 1. Roles
  const roleCustomer = await prisma.role.upsert({
    where: { name: 'CUSTOMER' },
    update: {},
    create: { name: 'CUSTOMER', description: 'Khách hàng mua sắm trực tuyến' },
  });
  const roleStaff = await prisma.role.upsert({
    where: { name: 'STAFF' },
    update: {},
    create: { name: 'STAFF', description: 'Nhân viên xử lý đơn hàng và CSKH' },
  });
  const roleAdmin = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: { name: 'ADMIN', description: 'Quản trị viên toàn hệ thống' },
  });

  // 2. Demo Users
  const passwordHash = await bcrypt.hash('Password123!', 10);

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@furnihome.vn' },
    update: {},
    create: {
      roleId: roleAdmin.id,
      fullName: 'Nguyễn Minh Quân (Admin)',
      email: 'admin@furnihome.vn',
      passwordHash,
      phone: '0901000001',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
  });

  const staffUser = await prisma.user.upsert({
    where: { email: 'staff@furnihome.vn' },
    update: {},
    create: {
      roleId: roleStaff.id,
      fullName: 'Trần Thảo Vy (Staff)',
      email: 'staff@furnihome.vn',
      passwordHash,
      phone: '0901000002',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.employee.upsert({
    where: { userId: staffUser.id },
    update: {},
    create: {
      userId: staffUser.id,
      employeeCode: 'NV001',
      position: 'Chuyên viên Xử lý đơn & CSKH',
      hireDate: new Date('2025-02-01'),
      status: 'ACTIVE',
    },
  });

  const customerUser = await prisma.user.upsert({
    where: { email: 'customer@furnihome.vn' },
    update: {},
    create: {
      roleId: roleCustomer.id,
      fullName: 'Lê Hoàng Anh',
      email: 'customer@furnihome.vn',
      passwordHash,
      phone: '0909123456',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
  });

  const existingAddr = await prisma.address.findFirst({ where: { userId: customerUser.id } });
  const customerAddr = existingAddr ?? (await prisma.address.create({
    data: {
      userId: customerUser.id,
      recipientName: 'Lê Hoàng Anh',
      phone: '0909123456',
      province: 'TP. Hồ Chí Minh',
      district: 'TP. Thủ Đức',
      ward: 'Phường Thảo Điền',
      streetAddress: '45 Xuân Thủy, Khu dân cư Thảo Điền',
      isDefault: true,
    },
  }));

  // 3. Store Settings
  const existingSettings = await prisma.storeSetting.findFirst();
  if (!existingSettings) {
    await prisma.storeSetting.create({ data: {} });
  }

  // 4. Categories (Hierarchical: Phòng -> Loại sản phẩm)
  const catLiving = await prisma.category.upsert({
    where: { slug: 'phong-khach' },
    update: {},
    create: {
      name: 'Phòng khách',
      slug: 'phong-khach',
      description: 'Sofa, ghế thư giãn, bàn trà và kệ tivi cho không gian sum vầy.',
      image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80',
    },
  });
  const catBedroom = await prisma.category.upsert({
    where: { slug: 'phong-ngu' },
    update: {},
    create: {
      name: 'Phòng ngủ',
      slug: 'phong-ngu',
      description: 'Giường ngủ gỗ tự nhiên, tủ quần áo và tab đầu giường êm ái.',
      image: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=900&q=80',
    },
  });
  const catDining = await prisma.category.upsert({
    where: { slug: 'phong-an' },
    update: {},
    create: {
      name: 'Phòng ăn & Bếp',
      slug: 'phong-an',
      description: 'Bàn ăn gỗ sồi, ghế ăn bọc nỉ và tủ lưu trữ tiện nghi.',
      image: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=900&q=80',
    },
  });
  const catOffice = await prisma.category.upsert({
    where: { slug: 'phong-lam-viec' },
    update: {},
    create: {
      name: 'Phòng làm việc',
      slug: 'phong-lam-viec',
      description: 'Bàn làm việc tối giản, ghế công thái học và kệ sách module.',
      image: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=900&q=80',
    },
  });
  const catDecor = await prisma.category.upsert({
    where: { slug: 'den-va-trang-tri' },
    update: {},
    create: {
      name: 'Đèn & Trang trí',
      slug: 'den-va-trang-tri',
      description: 'Đèn bàn gốm, đèn sàn, thảm len dệt tay và bình decor.',
      image: 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=900&q=80',
    },
  });

  // Child Categories
  const subSofa = await prisma.category.upsert({
    where: { slug: 'sofa' },
    update: {},
    create: { name: 'Sofa & Ghế thư giãn', slug: 'sofa', parentId: catLiving.id },
  });
  const subCoffeeTable = await prisma.category.upsert({
    where: { slug: 'ban-tra-ke-tivi' },
    update: {},
    create: { name: 'Bàn trà & Kệ Tivi', slug: 'ban-tra-ke-tivi', parentId: catLiving.id },
  });
  const subBed = await prisma.category.upsert({
    where: { slug: 'giuong-ngu' },
    update: {},
    create: { name: 'Giường ngủ & Tủ áo', slug: 'giuong-ngu', parentId: catBedroom.id },
  });
  const subDiningTable = await prisma.category.upsert({
    where: { slug: 'ban-ghe-an' },
    update: {},
    create: { name: 'Bàn & Ghế ăn', slug: 'ban-ghe-an', parentId: catDining.id },
  });
  const subDesk = await prisma.category.upsert({
    where: { slug: 'ban-lam-viec-ke-sach' },
    update: {},
    create: { name: 'Bàn làm việc & Kệ sách', slug: 'ban-lam-viec-ke-sach', parentId: catOffice.id },
  });

  // 5. Brands
  const brandNordic = await prisma.brand.upsert({
    where: { slug: 'nordic-craft' },
    update: {},
    create: { name: 'Nordic Craft', slug: 'nordic-craft', description: 'Chế tác gỗ sồi Bắc Âu chuẩn FSC' },
  });
  const brandKanso = await prisma.brand.upsert({
    where: { slug: 'kanso-studio' },
    update: {},
    create: { name: 'Kanso Studio', slug: 'kanso-studio', description: 'Thiết kế Japandi tinh giản và cân bằng' },
  });
  const brandAtelier = await prisma.brand.upsert({
    where: { slug: 'atelier-home' },
    update: {},
    create: { name: 'Atelier Home', slug: 'atelier-home', description: 'Đồ nội thất và đèn trang trí đương đại' },
  });

  // 6. Styles
  const styleScandi = await prisma.style.upsert({
    where: { slug: 'scandinavian' },
    update: {},
    create: {
      name: 'Scandinavian',
      slug: 'scandinavian',
      description: 'Ánh sáng tự nhiên, gỗ sáng màu và đường nét ấm áp.',
      image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80',
    },
  });
  const styleJapandi = await prisma.style.upsert({
    where: { slug: 'japandi' },
    update: {},
    create: {
      name: 'Japandi',
      slug: 'japandi',
      description: 'Giao thoa tinh thần Nhật Bản và công năng Bắc Âu.',
      image: 'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?auto=format&fit=crop&w=900&q=80',
    },
  });
  const styleMinimal = await prisma.style.upsert({
    where: { slug: 'minimalism' },
    update: {},
    create: {
      name: 'Minimalism',
      slug: 'minimalism',
      description: 'Tối giản chi tiết thừa, tôn vinh không gian thoáng.',
      image: 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=900&q=80',
    },
  });
  const styleModern = await prisma.style.upsert({
    where: { slug: 'modern' },
    update: {},
    create: {
      name: 'Modern',
      slug: 'modern',
      description: 'Đường nét dứt khoát, vật liệu hiện đại và tiện nghi.',
      image: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=900&q=80',
    },
  });

  // 7. Products + Variants + Images + Styles
  const productsSeed = [
    {
      name: 'Sofa Băng Hollis 3 Chỗ Vải Bouclé',
      slug: 'sofa-bang-hollis-3-cho-vai-boucle',
      categoryId: subSofa.id,
      brandId: brandNordic.id,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Sofa Hollis được chế tác với khung gỗ sồi sấy khô chuẩn FSC kết hợp đệm mút đàn hồi cao và vỏ bọc vải Bouclé mềm mại, dễ dàng tháo giặt.',
      specifications: {
        Khung: 'Gỗ sồi tự nhiên sấy khô chuẩn FSC',
        'Đệm ngồi': 'Foam D40 kết hợp lông vũ nhân tạo',
        'Vỏ bọc': 'Vải Bouclé / Da Microfiber cao cấp',
        'Lắp đặt': 'Lắp chân gỗ trong 10 phút',
      },
      styleIds: [styleScandi.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1567016432779-094069958ea5?auto=format&fit=crop&w=1000&q=80', isPrimary: false },
        { url: 'https://images.unsplash.com/photo-1493663284031-b7e3aefcae8e?auto=format&fit=crop&w=1000&q=80', isPrimary: false },
      ],
      variants: [
        { sku: 'SF-HOL-BE-220', color: 'Kem Be', colorHex: '#E6DEC8', material: 'Vải Bouclé', widthCm: 220, depthCm: 92, heightCm: 82, price: 14500000, originalPrice: 16900000, stockQuantity: 12, minStockLevel: 3 },
        { sku: 'SF-HOL-GR-220', color: 'Xám Tro', colorHex: '#8E8E8A', material: 'Vải Bố Linen', widthCm: 220, depthCm: 92, heightCm: 82, price: 13900000, originalPrice: 15500000, stockQuantity: 4, minStockLevel: 5 },
        { sku: 'SF-HOL-BR-260', color: 'Nâu Cognac', colorHex: '#8C583A', material: 'Da Bò Microfiber', widthCm: 260, depthCm: 95, heightCm: 82, price: 18500000, originalPrice: null, stockQuantity: 7, minStockLevel: 3 },
      ],
    },
    {
      name: 'Sofa Chữ L Modular Dune Phòng Khách Lớn',
      slug: 'sofa-chu-l-modular-dune',
      categoryId: subSofa.id,
      brandId: brandKanso.id,
      warrantyMonths: 36,
      isFeatured: true,
      description: 'Thiết kế module linh hoạt với góc chữ L rộng rãi, tôn vinh trải nghiệm thư giãn chuẩn Japandi cho phòng khách hiện đại.',
      specifications: {
        Khung: 'Gỗ thông New Zealand kết hợp plywood chịu lực',
        'Đệm ngồi': 'Lò xo túi độc lập + Memory Foam',
        'Kiểu dáng': 'Modular ghép nối linh hoạt',
      },
      styleIds: [styleJapandi.id, styleModern.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1000&q=80', isPrimary: false },
      ],
      variants: [
        { sku: 'SF-DUN-IV-270', color: 'Trắng Ngà', colorHex: '#F3EFE6', material: 'Vải Linen Bỉ', widthCm: 270, depthCm: 165, heightCm: 76, price: 24500000, originalPrice: 27900000, stockQuantity: 6, minStockLevel: 2 },
        { sku: 'SF-DUN-OL-270', color: 'Xanh Olive', colorHex: '#555E4B', material: 'Vải Nhung Lì', widthCm: 270, depthCm: 165, heightCm: 76, price: 25200000, originalPrice: null, stockQuantity: 2, minStockLevel: 3 },
      ],
    },
    {
      name: 'Ghế Thư Giãn Cove Khung Gỗ Sồi',
      slug: 'ghe-thu-gian-cove-go-soi',
      categoryId: subSofa.id,
      brandId: brandNordic.id,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Chiếc ghế lounge biểu tượng với tay vịn gỗ sồi bo tròn thủ công và phần tựa lưng ngả nhẹ lý tưởng cho góc đọc sách.',
      specifications: {
        Khung: 'Gỗ sồi Mỹ nguyên khối',
        'Hoàn thiện': 'Dầu lau tự nhiên giữ vân gỗ',
      },
      styleIds: [styleScandi.id, styleJapandi.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=1000&q=80', isPrimary: false },
      ],
      variants: [
        { sku: 'CH-COV-BE-74', color: 'Be Sáng', colorHex: '#DDD3C2', material: 'Gỗ sồi & Vải nỉ', widthCm: 74, depthCm: 78, heightCm: 76, price: 6850000, originalPrice: 7900000, stockQuantity: 15, minStockLevel: 5 },
        { sku: 'CH-COV-TR-74', color: 'Đất Nung', colorHex: '#A75D43', material: 'Gỗ sồi & Nhung', widthCm: 74, depthCm: 78, heightCm: 76, price: 7200000, originalPrice: null, stockQuantity: 9, minStockLevel: 4 },
      ],
    },
    {
      name: 'Bàn Trà Tròn Riven Gỗ Óc Chó',
      slug: 'ban-tra-tron-riven-go-oc-cho',
      categoryId: subCoffeeTable.id,
      brandId: brandKanso.id,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Bàn trà dáng thấp tối giản với chân trụ vững chãi, bề mặt veneer óc chó xử lý chống ẩm và trầy xước nhẹ.',
      specifications: {
        'Chất liệu mặt': 'Gỗ óc chó tự nhiên phủ sơn mờ',
        'Tải trọng tối đa': '45 kg',
      },
      styleIds: [styleJapandi.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&w=1000&q=80', isPrimary: false },
      ],
      variants: [
        { sku: 'TB-RIV-WA-90', color: 'Nâu Óc Chó', colorHex: '#5C4033', material: 'Gỗ óc chó', widthCm: 90, depthCm: 90, heightCm: 34, price: 4950000, originalPrice: 5600000, stockQuantity: 18, minStockLevel: 5 },
        { sku: 'TB-RIV-OA-90', color: 'Sồi Tự Nhiên', colorHex: '#C5A47E', material: 'Gỗ sồi', widthCm: 90, depthCm: 90, heightCm: 34, price: 4450000, originalPrice: null, stockQuantity: 11, minStockLevel: 5 },
      ],
    },
    {
      name: 'Kệ Tivi Bessen Gỗ Sồi 2 Ngăn Kéo',
      slug: 'ke-tivi-bessen-go-soi',
      categoryId: subCoffeeTable.id,
      brandId: brandNordic.id,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Kệ tivi thanh thoát với hệ thống luồn dây giấu kín phía sau và ray trượt giảm chấn êm ái.',
      specifications: {
        'Phù hợp TV': '43 – 75 inch',
        'Phụ kiện': 'Ray giảm chấn Hafele',
      },
      styleIds: [styleScandi.id, styleModern.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'TV-BES-OA-160', color: 'Vàng Sồi', colorHex: '#C9A87C', material: 'Gỗ sồi', widthCm: 160, depthCm: 42, heightCm: 50, price: 7800000, originalPrice: 8500000, stockQuantity: 8, minStockLevel: 3 },
        { sku: 'TV-BES-OA-200', color: 'Vàng Sồi', colorHex: '#C9A87C', material: 'Gỗ sồi', widthCm: 200, depthCm: 42, heightCm: 50, price: 9200000, originalPrice: null, stockQuantity: 5, minStockLevel: 3 },
      ],
    },
    {
      name: 'Giường Ngủ Wren Đầu Giường Bọc Nỉ',
      slug: 'giuong-ngu-wren-boc-ni',
      categoryId: subBed.id,
      brandId: brandNordic.id,
      warrantyMonths: 36,
      isFeatured: true,
      description: 'Khung giường gỗ sồi chắc chắn kết hợp tựa đầu giường bọc nỉ êm ái, mang đến giấc ngủ sâu và vẻ ấm cúng cho phòng ngủ.',
      specifications: {
        'Kích thước nệm': '160×200 cm hoặc 180×200 cm',
        'Vạt giường': 'Nan gỗ đàn hồi thoáng khí',
      },
      styleIds: [styleScandi.id, styleModern.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1000&q=80', isPrimary: false },
      ],
      variants: [
        { sku: 'BD-WRE-160', color: 'Sồi & Kem', colorHex: '#D8C7B0', material: 'Gỗ sồi & Vải nỉ', widthCm: 172, depthCm: 214, heightCm: 105, price: 13500000, originalPrice: 15200000, stockQuantity: 9, minStockLevel: 3 },
        { sku: 'BD-WRE-180', color: 'Óc chó & Xám', colorHex: '#6F5846', material: 'Gỗ óc chó & Vải nỉ', widthCm: 192, depthCm: 214, heightCm: 105, price: 15800000, originalPrice: null, stockQuantity: 6, minStockLevel: 3 },
      ],
    },
    {
      name: 'Tủ Quần Áo Cửa Lùa Sora Gỗ Tần Bì',
      slug: 'tu-quan-ao-sora-go-tan-bi',
      categoryId: subBed.id,
      brandId: brandKanso.id,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Tủ quần áo cửa lùa tiết kiệm diện tích mở cánh, chia khoang thông minh cho đồ treo dài và đồ gấp.',
      specifications: {
        'Số cánh': '2 cánh trượt giảm chấn',
        'Bên trong': 'Thanh treo hợp kim + 3 hộc kéo',
      },
      styleIds: [styleJapandi.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1558997519-83ea9252edf8?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'WD-SOR-160', color: 'Tần Bì Sáng', colorHex: '#D6BFA3', material: 'Gỗ tần bì', widthCm: 160, depthCm: 60, heightCm: 210, price: 16900000, originalPrice: 18500000, stockQuantity: 5, minStockLevel: 2 },
      ],
    },
    {
      name: 'Bộ Bàn Ăn Gỗ Sồi Oslo 6 Ghế',
      slug: 'bo-ban-an-oslo-go-soi',
      categoryId: subDiningTable.id,
      brandId: brandNordic.id,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Bàn ăn mặt gỗ nguyên tấm vát cạnh mềm mại kết hợp ghế ăn lưng cong ôm trọn cột sống.',
      specifications: {
        'Sức chứa': '4–8 người',
        'Bề mặt': 'Chống thấm nước và vết ố trà cà phê',
      },
      styleIds: [styleScandi.id, styleModern.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&w=1000&q=80', isPrimary: false },
      ],
      variants: [
        { sku: 'DN-OSL-160', color: 'Sồi Tự Nhiên', colorHex: '#C7A982', material: 'Gỗ sồi', widthCm: 160, depthCm: 85, heightCm: 75, price: 11200000, originalPrice: 12800000, stockQuantity: 10, minStockLevel: 3 },
        { sku: 'DN-OSL-200', color: 'Nâu Ấm', colorHex: '#7A5B43', material: 'Gỗ sồi nhuộm óc chó', widthCm: 200, depthCm: 95, heightCm: 75, price: 14600000, originalPrice: null, stockQuantity: 3, minStockLevel: 3 },
      ],
    },
    {
      name: 'Bàn Làm Việc Tối Giản Kova Có Ngăn Kéo',
      slug: 'ban-lam-viec-kova-toi-gian',
      categoryId: subDesk.id,
      brandId: brandAtelier.id,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Bàn làm việc tại nhà gọn gàng với khay giấu ổ điện và 2 ngăn kéo đựng tài liệu phẳng.',
      specifications: {
        'Mặt bàn': 'Gỗ sồi phủ Melamine chống xước',
        Khung: 'Thép sơn tĩnh điện mờ',
      },
      styleIds: [styleMinimal.id, styleModern.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'DK-KOV-120', color: 'Sồi & Đen', colorHex: '#B69A7B', material: 'Gỗ & Kim loại', widthCm: 120, depthCm: 60, heightCm: 75, price: 3850000, originalPrice: 4300000, stockQuantity: 22, minStockLevel: 5 },
        { sku: 'DK-KOV-140', color: 'Sồi & Trắng', colorHex: '#EAE5DC', material: 'Gỗ & Kim loại', widthCm: 140, depthCm: 70, heightCm: 75, price: 4450000, originalPrice: null, stockQuantity: 14, minStockLevel: 5 },
      ],
    },
    {
      name: 'Kệ Sách Đứng Norra 5 Tầng Gỗ Tự Nhiên',
      slug: 'ke-sach-dung-norra-5-tang',
      categoryId: subDesk.id,
      brandId: brandNordic.id,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Kệ sách đứng dáng mở tích hợp tủ cánh kín bên dưới giúp góc làm việc hoặc phòng khách luôn ngăn nắp.',
      specifications: {
        'Số tầng': '4 tầng mở + 1 hộc tủ kín',
        'Chống lật': 'Kèm pát cố định tường an toàn',
      },
      styleIds: [styleScandi.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1594620302200-9a762244a156?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'BK-NOR-85', color: 'Nâu Gỗ Ấm', colorHex: '#A67B5B', material: 'Gỗ thông & MDF veneer', widthCm: 85, depthCm: 36, heightCm: 185, price: 5400000, originalPrice: null, stockQuantity: 10, minStockLevel: 3 },
      ],
    },
    {
      name: 'Đèn Bàn Gốm Thủ Công Alder Chụp Vải Linen',
      slug: 'den-ban-gom-alder-chup-linen',
      categoryId: catDecor.id,
      brandId: brandAtelier.id,
      warrantyMonths: 12,
      isFeatured: true,
      description: 'Thân đèn gốm men lì kết hợp chao đèn vải linen dệt thô tạo ánh sáng vàng ấm 2700K dịu mắt cho bàn trà hoặc tab đầu giường.',
      specifications: {
        'Đui đèn': 'E27 kèm bóng LED ánh sáng ấm 7W',
        'Chiều dài dây': '180 cm bọc dù có công tắc',
      },
      styleIds: [styleJapandi.id, styleScandi.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'LP-ALD-CR', color: 'Kem Gốm', colorHex: '#E5DDD0', material: 'Gốm & Vải Linen', widthCm: 32, depthCm: 32, heightCm: 48, price: 1450000, originalPrice: 1750000, stockQuantity: 25, minStockLevel: 6 },
        { sku: 'LP-ALD-OL', color: 'Xanh Rêu', colorHex: '#4E5D4E', material: 'Gốm & Vải Linen', widthCm: 32, depthCm: 32, heightCm: 48, price: 1550000, originalPrice: null, stockQuantity: 1, minStockLevel: 5 },
      ],
    },
    {
      name: 'Thảm Len Dệt Tay Calder Khổ Lớn',
      slug: 'tham-len-det-tay-calder',
      categoryId: catDecor.id,
      brandId: brandAtelier.id,
      warrantyMonths: 12,
      isFeatured: false,
      description: 'Thảm dệt từ sợi len tự nhiên pha đay mềm mại dưới bàn chân, giúp định hình rõ cụm sofa phòng khách.',
      specifications: {
        'Độ dày': '12 mm dệt vòng lặp chắc chắn',
        'Vệ sinh': 'Hút bụi định kỳ, giặt khô chuyên dụng',
      },
      styleIds: [styleScandi.id, styleJapandi.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1600166898405-da9535204843?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'RG-CAL-160', color: 'Yến Mạch', colorHex: '#DDD5C7', material: 'Len & Sợi đay', widthCm: 160, depthCm: 230, heightCm: 1.2, price: 3200000, originalPrice: 3600000, stockQuantity: 14, minStockLevel: 4 },
        { sku: 'RG-CAL-200', color: 'Be Cát', colorHex: '#CBBBA4', material: 'Len & Sợi đay', widthCm: 200, depthCm: 300, heightCm: 1.2, price: 4600000, originalPrice: null, stockQuantity: 0, minStockLevel: 3 },
      ],
    },
    // --- 18 SẢN PHẨM BỔ SUNG ĐA DẠNG HẠNG MỤC ---
    {
      name: 'Sofa Băng Da Bò Milan 2 Chỗ Gọn Nhẹ',
      slug: 'sofa-bang-da-bo-milan-2-cho',
      categoryId: subSofa.id,
      brandId: brandAtelier.id,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Thiết kế nhỏ gọn lý tưởng cho căn hộ studio và phòng khách vừa, bọc da bò thuộc cao cấp mềm mại kết hợp chân sắt sơn tĩnh điện thanh mảnh.',
      specifications: {
        Khung: 'Gỗ thông sấy kết hợp khung thép gia cường',
        'Đệm ngồi': 'Foam mật độ cao đàn hồi êm ái',
      },
      styleIds: [styleModern.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1540574163026-643ea20ade25?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1550254478-ead40cc54513?auto=format&fit=crop&w=1000&q=80', isPrimary: false },
      ],
      variants: [
        { sku: 'SF-MIL-CA-165', color: 'Nâu Caramel', colorHex: '#9C5C38', material: 'Da Bò Thuộc', widthCm: 165, depthCm: 84, heightCm: 78, price: 16800000, originalPrice: 18900000, stockQuantity: 9, minStockLevel: 3 },
        { sku: 'SF-MIL-BK-165', color: 'Đen Than', colorHex: '#2C2C2C', material: 'Da Bò Thuộc', widthCm: 165, depthCm: 84, heightCm: 78, price: 16800000, originalPrice: null, stockQuantity: 6, minStockLevel: 3 },
      ],
    },
    {
      name: 'Ghế Đôn Tròn Bọc Vải Bouclé Puff',
      slug: 'ghe-don-tron-vai-boucle-puff',
      categoryId: subSofa.id,
      brandId: brandNordic.id,
      warrantyMonths: 12,
      isFeatured: false,
      description: 'Ghế đôn đa năng dùng gác chân cạnh sofa, làm ghế phụ khi có khách hoặc đôn thay giày tại sảnh ra vào.',
      specifications: {
        'Tải trọng': '120 kg',
        'Vỏ bọc': 'Vải Bouclé dày dặn chống xù',
      },
      styleIds: [styleScandi.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'OT-PUF-IV-45', color: 'Trắng Kem', colorHex: '#EFECE6', material: 'Vải Bouclé', widthCm: 45, depthCm: 45, heightCm: 42, price: 1950000, originalPrice: 2300000, stockQuantity: 20, minStockLevel: 5 },
        { sku: 'OT-PUF-BR-45', color: 'Nâu Đất', colorHex: '#7A5C48', material: 'Vải Nhung', widthCm: 45, depthCm: 45, heightCm: 42, price: 2050000, originalPrice: null, stockQuantity: 11, minStockLevel: 5 },
      ],
    },
    {
      name: 'Bàn Trà Đôi Mặt Đá Marble Aura',
      slug: 'ban-tra-doi-mat-da-marble-aura',
      categoryId: subCoffeeTable.id,
      brandId: brandAtelier.id,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Cặp bàn trà lồng thông minh mặt đá marble vân mây tự nhiên, dễ dàng kéo rộng khi tiếp khách hoặc xếp gọn tiết kiệm diện tích.',
      specifications: {
        'Mặt bàn': 'Đá Marble nhân tạo chống thấm ố',
        Khung: 'Thép sơn tĩnh điện vàng đồng / đen mờ',
      },
      styleIds: [styleModern.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'TB-AUR-WH-80', color: 'Trắng Vân Mây', colorHex: '#F2F0EB', material: 'Đá Marble & Kim loại', widthCm: 80, depthCm: 80, heightCm: 40, price: 5900000, originalPrice: 6800000, stockQuantity: 10, minStockLevel: 3 },
        { sku: 'TB-AUR-BK-80', color: 'Đen Vân Tia', colorHex: '#353535', material: 'Đá Marble & Kim loại', widthCm: 80, depthCm: 80, heightCm: 40, price: 6200000, originalPrice: null, stockQuantity: 4, minStockLevel: 3 },
      ],
    },
    {
      name: 'Tủ Trang Trí Sideboard Gỗ Tần Bì Lumo',
      slug: 'tu-trang-tri-sideboard-lumo',
      categoryId: subCoffeeTable.id,
      brandId: brandKanso.id,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Tủ thấp đa năng phù hợp đặt phòng khách hoặc hành lang, mặt cánh mây mắt cáo thoáng khí mang nét ấm áp Á Đông.',
      specifications: {
        'Cánh tủ': 'Gỗ tần bì kết hợp đan mây tự nhiên',
        'Chịu lực': 'Mặt trên chịu tải 50 kg',
      },
      styleIds: [styleJapandi.id, styleScandi.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'SB-LUM-140', color: 'Tần Bì Tự Nhiên', colorHex: '#CFAF86', material: 'Gỗ tần bì & Mây', widthCm: 140, depthCm: 40, heightCm: 76, price: 8900000, originalPrice: 9800000, stockQuantity: 7, minStockLevel: 2 },
      ],
    },
    {
      name: 'Giường Ngủ Gỗ Sồi Nhật Kanso Chân Thấp',
      slug: 'giuong-ngu-go-soi-kanso-chan-thap',
      categoryId: subBed.id,
      brandId: brandKanso.id,
      warrantyMonths: 36,
      isFeatured: true,
      description: 'Giường ngủ phong cách Nhật tối giản với kết cấu mộng gỗ chắc chắn, chiều cao thấp giúp căn phòng ngủ trông cao và thoáng hơn.',
      specifications: {
        'Chất liệu': '100% gỗ sồi trắng nguyên khối',
        'Chiều cao gầm': '14 cm (lọt robot hút bụi)',
      },
      styleIds: [styleJapandi.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1616594039964-ae9021a400a0?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'BD-KAN-160', color: 'Sồi Tự Nhiên', colorHex: '#C8AA84', material: 'Gỗ sồi', widthCm: 168, depthCm: 210, heightCm: 85, price: 11800000, originalPrice: 13200000, stockQuantity: 8, minStockLevel: 3 },
        { sku: 'BD-KAN-180', color: 'Sồi Tự Nhiên', colorHex: '#C8AA84', material: 'Gỗ sồi', widthCm: 188, depthCm: 210, heightCm: 85, price: 13400000, originalPrice: null, stockQuantity: 5, minStockLevel: 3 },
      ],
    },
    {
      name: 'Tab Đầu Giường 2 Ngăn Kéo Nori',
      slug: 'tab-dau-giuong-2-ngan-keo-nori',
      categoryId: subBed.id,
      brandId: brandNordic.id,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Tủ đầu giường nhỏ gọn với 2 ngăn kéo ray giảm chấn êm ái và phần tay nắm âm tinh tế.',
      specifications: {
        'Số ngăn': '2 ngăn kéo trượt êm',
        'Gỗ': 'Gỗ sồi kết hợp veneer tự nhiên',
      },
      styleIds: [styleScandi.id, styleJapandi.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'NS-NOR-48-OA', color: 'Vàng Sồi', colorHex: '#C7A67B', material: 'Gỗ sồi', widthCm: 48, depthCm: 40, heightCm: 52, price: 2450000, originalPrice: 2850000, stockQuantity: 16, minStockLevel: 4 },
        { sku: 'NS-NOR-48-WA', color: 'Nâu Óc Chó', colorHex: '#5F4332', material: 'Gỗ óc chó', widthCm: 48, depthCm: 40, heightCm: 52, price: 2650000, originalPrice: null, stockQuantity: 9, minStockLevel: 4 },
      ],
    },
    {
      name: 'Bàn Trang Điểm Gương Tròn Clara Gỗ Sồi',
      slug: 'ban-trang-diem-guong-tron-clara',
      categoryId: subBed.id,
      brandId: brandNordic.id,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Bàn trang điểm thanh lịch tích hợp gương tròn soi sắc nét, 2 ngăn kéo phân ô mỹ phẩm và đôn ngồi bọc nỉ đồng bộ.',
      specifications: {
        'Bộ sản phẩm': 'Bàn + Gương tròn + Ghế đôn bọc vải',
        'Ngăn kéo': 'Chia ô đựng phụ kiện tiện lợi',
      },
      styleIds: [styleScandi.id, styleModern.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'VD-CLA-90', color: 'Kem & Sồi', colorHex: '#E0D5C5', material: 'Gỗ sồi & Kính', widthCm: 90, depthCm: 45, heightCm: 132, price: 5200000, originalPrice: 5900000, stockQuantity: 11, minStockLevel: 3 },
      ],
    },
    {
      name: 'Tủ Ngăn Kéo 6 Hộc Gỗ Sồi Moka',
      slug: 'tu-ngan-keo-6-hoc-moka',
      categoryId: subBed.id,
      brandId: brandKanso.id,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Tủ lưu trữ 6 ngăn kéo rộng rãi giúp sắp xếp quần áo gấp, khăn trải giường và phụ kiện gọn gàng trong phòng ngủ.',
      specifications: {
        'Sức chứa': '6 ngăn kéo sâu 18 cm',
        'An toàn': 'Tích hợp dây neo chống đổ tường',
      },
      styleIds: [styleMinimal.id, styleScandi.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1558997519-83ea9252edf8?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'CH-MOK-120', color: 'Nâu Cà Phê', colorHex: '#7A5B47', material: 'Gỗ sồi', widthCm: 120, depthCm: 45, heightCm: 82, price: 7900000, originalPrice: null, stockQuantity: 6, minStockLevel: 2 },
      ],
    },
    {
      name: 'Ghế Ăn Gỗ Sồi Wishbone Đan Dây Cói',
      slug: 'ghe-an-go-soi-wishbone',
      categoryId: subDiningTable.id,
      brandId: brandNordic.id,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Mẫu ghế ăn biểu tượng Bắc Âu với tựa lưng chữ Y uốn cong bằng hơi nước và mặt ngồi đan dây giấy xoắn thủ công thoáng khí.',
      specifications: {
        Khung: 'Gỗ sồi đặc uốn cong nguyên khối',
        'Mặt ngồi': 'Dây cói giấy xoắn 3 lớp bền chắc',
      },
      styleIds: [styleScandi.id, styleJapandi.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'DC-WIS-OA', color: 'Sồi Tự Nhiên', colorHex: '#C7A982', material: 'Gỗ sồi & Dây cói', widthCm: 55, depthCm: 51, heightCm: 76, price: 2150000, originalPrice: 2500000, stockQuantity: 32, minStockLevel: 8 },
        { sku: 'DC-WIS-BK', color: 'Đen Mờ', colorHex: '#282828', material: 'Gỗ tần bì & Dây cói', widthCm: 55, depthCm: 51, heightCm: 76, price: 2250000, originalPrice: null, stockQuantity: 18, minStockLevel: 6 },
      ],
    },
    {
      name: 'Bàn Ăn Tròn 4 Người Vera Mặt Đá Ceramic',
      slug: 'ban-an-tron-vera-ceramic',
      categoryId: subDiningTable.id,
      brandId: brandAtelier.id,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Bàn ăn tròn tiết kiệm không gian và tạo cảm giác quây quần, mặt đá Ceramic chịu nhiệt 1200°C chống trầy dao kéo.',
      specifications: {
        'Mặt bàn': 'Ceramic dày 12 mm vân đá mờ',
        'Sức chứa': '4–5 người ngồi thoải mái',
      },
      styleIds: [styleModern.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1615066390971-03e4e1c36ddf?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'DT-VER-110-WH', color: 'Trắng Sứ', colorHex: '#F3F2EE', material: 'Đá Ceramic & Gỗ', widthCm: 110, depthCm: 110, heightCm: 75, price: 8500000, originalPrice: 9600000, stockQuantity: 7, minStockLevel: 3 },
        { sku: 'DT-VER-120-GR', color: 'Xám Xi Măng', colorHex: '#8A8B88', material: 'Đá Ceramic & Kim loại', widthCm: 120, depthCm: 120, heightCm: 75, price: 9200000, originalPrice: null, stockQuantity: 5, minStockLevel: 3 },
      ],
    },
    {
      name: 'Ghế Bar Đảo Bếp Khung Sắt Bọc Da Sol',
      slug: 'ghe-bar-dao-bep-sol',
      categoryId: subDiningTable.id,
      brandId: brandAtelier.id,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Ghế quầy bar chiều cao ngồi 65 cm chuẩn đảo bếp gia đình, đệm bọc da PU chống nước dễ lau chùi dầu mỡ.',
      specifications: {
        'Chiều cao mặt ngồi': '65 cm (phù hợp quầy cao 90 cm)',
        Chân: 'Thép sơn tĩnh điện có gác chân',
      },
      styleIds: [styleModern.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'BS-SOL-BR', color: 'Nâu Bò', colorHex: '#9A6341', material: 'Da & Kim loại', widthCm: 44, depthCm: 46, heightCm: 92, price: 1850000, originalPrice: 2100000, stockQuantity: 24, minStockLevel: 6 },
        { sku: 'BS-SOL-BK', color: 'Đen Tuyền', colorHex: '#252525', material: 'Da & Kim loại', widthCm: 44, depthCm: 46, heightCm: 92, price: 1850000, originalPrice: null, stockQuantity: 15, minStockLevel: 6 },
      ],
    },
    {
      name: 'Tủ Bếp Sideboard Đựng Chén Dĩa Nordic',
      slug: 'tu-bep-sideboard-dung-chen-dia-nordic',
      categoryId: subDiningTable.id,
      brandId: brandNordic.id,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Tủ phụ phòng ăn có kính sọc mờ che bụi cho ly tách, kèm ngăn kéo đựng dao nĩa và kệ đặt máy pha cà phê.',
      specifications: {
        Kính: 'Kính cường lực sọc dọc',
        'Đợt kệ': 'Điều chỉnh được 3 mức độ cao',
      },
      styleIds: [styleScandi.id, styleModern.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1617806118233-18e1de247200?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'KB-NOR-120', color: 'Sồi & Kính Mờ', colorHex: '#C8AB84', material: 'Gỗ sồi & Kính', widthCm: 120, depthCm: 42, heightCm: 165, price: 10900000, originalPrice: 12000000, stockQuantity: 4, minStockLevel: 2 },
      ],
    },
    {
      name: 'Ghế Công Thái Học Lưới Lưng Cao ErgoAir',
      slug: 'ghe-cong-thai-hoc-ergoair',
      categoryId: subDesk.id,
      brandId: brandAtelier.id,
      warrantyMonths: 36,
      isFeatured: true,
      description: 'Ghế làm việc công thái học bảo vệ thắt lưng khi ngồi lâu, tựa đầu 2D, tay vịn 3D và lưới thoáng khí đàn hồi cao.',
      specifications: {
        'Ngả lưng': 'Khóa 3 góc độ 90° / 110° / 135°',
        Piston: 'Class 4 chịu tải 135 kg',
      },
      styleIds: [styleModern.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'EC-ERG-GR', color: 'Xám Ghi', colorHex: '#7A7E82', material: 'Lưới & Hợp kim nhôm', widthCm: 66, depthCm: 64, heightCm: 122, price: 4900000, originalPrice: 5800000, stockQuantity: 15, minStockLevel: 4 },
        { sku: 'EC-ERG-BK', color: 'Đen', colorHex: '#202224', material: 'Lưới & Nhựa ABS', widthCm: 66, depthCm: 64, heightCm: 122, price: 4600000, originalPrice: null, stockQuantity: 19, minStockLevel: 4 },
      ],
    },
    {
      name: 'Bàn Làm Việc Nâng Hạ Thông Minh FlexDesk',
      slug: 'ban-lam-viec-nang-ha-flexdesk',
      categoryId: subDesk.id,
      brandId: brandAtelier.id,
      warrantyMonths: 36,
      isFeatured: false,
      description: 'Bàn nâng hạ độ cao bằng động cơ kép êm ái từ 72–118 cm giúp thay đổi tư thế đứng/ngồi linh hoạt, nhớ sẵn 4 vị trí.',
      specifications: {
        'Động cơ': 'Dual Motor < 45 dB, tải 100 kg',
        'Bảng điều khiển': 'Màn hình LED nhớ 4 độ cao',
      },
      styleIds: [styleModern.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'SD-FLX-140', color: 'Óc Chó & Đen', colorHex: '#6E503B', material: 'Gỗ & Khung thép', widthCm: 140, depthCm: 70, heightCm: 75, price: 7600000, originalPrice: 8500000, stockQuantity: 9, minStockLevel: 3 },
        { sku: 'SD-FLX-160', color: 'Trắng & Sồi', colorHex: '#EDEAE4', material: 'Gỗ & Khung thép', widthCm: 160, depthCm: 75, heightCm: 75, price: 8400000, originalPrice: null, stockQuantity: 5, minStockLevel: 3 },
      ],
    },
    {
      name: 'Tủ Hồ Sơ Di Động 3 Ngăn Kéo MiniCab',
      slug: 'tu-ho-so-di-dong-minicab',
      categoryId: subDesk.id,
      brandId: brandNordic.id,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Hộc tủ có bánh xe khóa trượt gọn dưới gầm bàn làm việc, tích hợp khóa tổng bảo mật tài liệu.',
      specifications: {
        'Bánh xe': '4 bánh xoay 360° có khóa hãm',
        'Khóa': '1 ổ khóa cho cả 3 ngăn kéo',
      },
      styleIds: [styleMinimal.id, styleScandi.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1594620302200-9a762244a156?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'FC-MIN-40-WH', color: 'Trắng Sữa', colorHex: '#F3F1EC', material: 'Gỗ MDF lõi xanh', widthCm: 40, depthCm: 46, heightCm: 60, price: 1950000, originalPrice: null, stockQuantity: 17, minStockLevel: 4 },
      ],
    },
    {
      name: 'Đèn Sàn Đứng Vòng Cung Kim Loại Halo',
      slug: 'den-san-dung-vong-cung-halo',
      categoryId: catDecor.id,
      brandId: brandAtelier.id,
      warrantyMonths: 12,
      isFeatured: true,
      description: 'Đèn sàn thân uốn vòng cung vươn qua sofa hoặc bàn đọc sách, đế đá tự nhiên nặng chống nghiêng đổ.',
      specifications: {
        'Đế đèn': 'Đá Marble nguyên khối đường kính 32 cm',
        'Công tắc': 'Đạp chân tiện lợi trên dây nguồn',
      },
      styleIds: [styleModern.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1507473885765-e6ed057f782c?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'FL-HAL-BR', color: 'Đồng Xước', colorHex: '#B69567', material: 'Kim loại & Đá Marble', widthCm: 40, depthCm: 105, heightCm: 185, price: 3150000, originalPrice: 3650000, stockQuantity: 10, minStockLevel: 3 },
        { sku: 'FL-HAL-BK', color: 'Đen Mờ', colorHex: '#252525', material: 'Kim loại & Đá Marble', widthCm: 40, depthCm: 105, heightCm: 185, price: 2950000, originalPrice: null, stockQuantity: 8, minStockLevel: 3 },
      ],
    },
    {
      name: 'Gương Đứng Toàn Thân Khung Gỗ Bo Tròn Mira',
      slug: 'guong-dung-toan-than-mira',
      categoryId: catDecor.id,
      brandId: brandNordic.id,
      warrantyMonths: 12,
      isFeatured: false,
      description: 'Gương soi toàn thân khung gỗ sồi bo góc mềm mại, có chân chống gập phía sau hoặc treo sát tường tùy chọn.',
      specifications: {
        'Mặt gương': 'Phôi Bỉ 5 mm tráng bạc không biến dạng hình',
        'Kiểu đặt': 'Chân đứng độc lập hoặc tựa tường',
      },
      styleIds: [styleScandi.id, styleJapandi.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1618220179428-22790b461013?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'MR-MIR-60-OA', color: 'Sồi Tự Nhiên', colorHex: '#C7A982', material: 'Gỗ sồi & Gương Bỉ', widthCm: 60, depthCm: 5, heightCm: 170, price: 2750000, originalPrice: 3100000, stockQuantity: 13, minStockLevel: 4 },
        { sku: 'MR-MIR-60-WA', color: 'Nâu Óc Chó', colorHex: '#634634', material: 'Gỗ óc chó & Gương Bỉ', widthCm: 60, depthCm: 5, heightCm: 170, price: 2950000, originalPrice: null, stockQuantity: 7, minStockLevel: 4 },
      ],
    },
    {
      name: 'Bộ Bình Gốm Thủ Công Men Mờ Wabi 3 Món',
      slug: 'bo-binh-gom-thu-cong-wabi-3-mon',
      categoryId: catDecor.id,
      brandId: brandKanso.id,
      warrantyMonths: 6,
      isFeatured: false,
      description: 'Set 3 bình gốm dáng hữu cơ tráng men cát lì, thích hợp cắm cành khô trang trí trên bàn trà, kệ tivi hoặc bàn ăn.',
      specifications: {
        'Số lượng': 'Set 3 bình kích thước cao 18 / 24 / 30 cm',
        'Chế tác': 'Nung nhiệt độ cao 1250°C chống thấm nước',
      },
      styleIds: [styleJapandi.id, styleMinimal.id],
      images: [
        { url: 'https://images.unsplash.com/photo-1612196808214-b8e1d6145a8c?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'DC-WAB-IV', color: 'Trắng Cát', colorHex: '#EBE6DC', material: 'Gốm sứ men lì', widthCm: 16, depthCm: 16, heightCm: 30, price: 890000, originalPrice: 1050000, stockQuantity: 28, minStockLevel: 8 },
        { sku: 'DC-WAB-TE', color: 'Nâu Đất Nung', colorHex: '#A76A52', material: 'Gốm sứ men lì', widthCm: 16, depthCm: 16, heightCm: 30, price: 890000, originalPrice: null, stockQuantity: 15, minStockLevel: 6 },
      ],
    },
  ];

  const createdVariants: Array<{ id: bigint; productId: bigint; name: string; sku: string; price: number; color: string | null; material: string | null }> = [];

  for (const p of productsSeed) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      const vars = await prisma.productVariant.findMany({ where: { productId: existing.id } });
      for (const v of vars) {
        createdVariants.push({
          id: v.id,
          productId: existing.id,
          name: existing.name,
          sku: v.sku,
          price: Number(v.price),
          color: v.color,
          material: v.material,
        });
      }
      continue;
    }

    const created = await prisma.product.create({
      data: {
        categoryId: p.categoryId,
        brandId: p.brandId,
        name: p.name,
        slug: p.slug,
        description: p.description,
        specifications: p.specifications,
        warrantyMonths: p.warrantyMonths,
        isFeatured: p.isFeatured,
        status: 'ACTIVE',
        productStyles: {
          create: p.styleIds.map((styleId) => ({ styleId })),
        },
        images: {
          create: p.images.map((img, idx) => ({
            imageUrl: img.url,
            isPrimary: img.isPrimary,
            sortOrder: idx,
          })),
        },
        variants: {
          create: p.variants.map((v) => ({
            sku: v.sku,
            color: v.color,
            colorHex: v.colorHex,
            material: v.material,
            widthCm: v.widthCm,
            depthCm: v.depthCm,
            heightCm: v.heightCm,
            price: v.price,
            originalPrice: v.originalPrice,
            stockQuantity: v.stockQuantity,
            minStockLevel: v.minStockLevel,
          })),
        },
      },
      include: { variants: true },
    });

    for (const v of created.variants) {
      createdVariants.push({
        id: v.id,
        productId: created.id,
        name: created.name,
        sku: v.sku,
        price: Number(v.price),
        color: v.color,
        material: v.material,
      });

      if (v.stockQuantity > 0) {
        await prisma.inventoryTransaction.create({
          data: {
            variantId: v.id,
            userId: adminUser.id,
            transactionType: 'IMPORT',
            quantity: v.stockQuantity,
            stockBefore: 0,
            stockAfter: v.stockQuantity,
            referenceType: 'SEED_INIT',
            reason: 'Nhập kho khởi tạo hệ thống FurniHome',
          },
        });
      }
    }
  }

  // 8. Coupons
  const now = new Date();
  const nextQuarter = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

  await prisma.coupon.upsert({
    where: { code: 'FURNI10' },
    update: {},
    create: {
      code: 'FURNI10',
      discountType: 'PERCENTAGE',
      discountValue: 10,
      minOrderAmount: 2000000,
      maxDiscount: 2000000,
      usageLimit: 100,
      usedCount: 2,
      startAt: now,
      endAt: nextQuarter,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'WELCOME500K' },
    update: {},
    create: {
      code: 'WELCOME500K',
      discountType: 'FIXED_AMOUNT',
      discountValue: 500000,
      minOrderAmount: 5000000,
      maxDiscount: 500000,
      usageLimit: 50,
      usedCount: 1,
      startAt: now,
      endAt: nextQuarter,
      isActive: true,
    },
  });

  // 9. Sample Completed Order + Review + Pending Order + Support Ticket
  const existingOrder = await prisma.order.findFirst({ where: { orderCode: 'FH-20261201-001' } });
  if (!existingOrder && createdVariants.length >= 2) {
    const v1 = createdVariants[0];
    const v2 = createdVariants[3] ?? createdVariants[1];

    const completedOrder = await prisma.order.create({
      data: {
        orderCode: 'FH-20261201-001',
        userId: customerUser.id,
        addressId: customerAddr.id,
        processedBy: staffUser.id,
        subtotal: v1.price,
        discountAmount: 0,
        shippingFee: 0,
        totalAmount: v1.price,
        paymentMethod: 'COD',
        paymentStatus: 'PAID',
        orderStatus: 'COMPLETED',
        shippingRecipient: customerAddr.recipientName,
        shippingPhone: customerAddr.phone,
        shippingAddress: `${customerAddr.streetAddress}, ${customerAddr.ward}, ${customerAddr.district}, ${customerAddr.province}`,
        note: 'Giao giờ hành chính, gọi trước 30 phút.',
        items: {
          create: [
            {
              variantId: v1.id,
              productName: v1.name,
              sku: v1.sku,
              variantDescription: `${v1.color ?? ''} · ${v1.material ?? ''}`,
              imageUrl: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1000&q=80',
              unitPrice: v1.price,
              quantity: 1,
              subtotal: v1.price,
            },
          ],
        },
        payments: {
          create: [
            {
              paymentMethod: 'COD',
              transactionCode: 'COD-20261201-001',
              amount: v1.price,
              status: 'PAID',
              paidAt: new Date(),
            },
          ],
        },
        statusHistory: {
          create: [
            { changedBy: customerUser.id, oldStatus: null, newStatus: 'PENDING', note: 'Khách hàng tạo đơn hàng' },
            { changedBy: staffUser.id, oldStatus: 'PENDING', newStatus: 'CONFIRMED', note: 'Nhân viên đã xác nhận qua điện thoại' },
            { changedBy: staffUser.id, oldStatus: 'CONFIRMED', newStatus: 'PROCESSING', note: 'Đóng gói tại kho Thủ Đức' },
            { changedBy: staffUser.id, oldStatus: 'PROCESSING', newStatus: 'SHIPPING', note: 'Bàn giao đội lắp đặt nội thành' },
            { changedBy: staffUser.id, oldStatus: 'SHIPPING', newStatus: 'COMPLETED', note: 'Giao lắp hoàn tất' },
          ],
        },
      },
      include: { items: true },
    });

    if (completedOrder.items[0]) {
      await prisma.review.create({
        data: {
          userId: customerUser.id,
          productId: v1.productId,
          orderItemId: completedOrder.items[0].id,
          rating: 5,
          comment: 'Vải Bouclé rất mềm, màu kem be sang đúng chất Scandinavian, đội ngũ giao lắp nhiệt tình.',
          imageUrl: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=800&q=80',
          status: 'VISIBLE',
        },
      });
    }

    await prisma.order.create({
      data: {
        orderCode: 'FH-20261202-002',
        userId: customerUser.id,
        addressId: customerAddr.id,
        subtotal: v2.price,
        discountAmount: 0,
        shippingFee: 150000,
        totalAmount: v2.price + 150000,
        paymentMethod: 'MOCK_ONLINE',
        paymentStatus: 'PAID',
        orderStatus: 'PENDING',
        shippingRecipient: customerAddr.recipientName,
        shippingPhone: customerAddr.phone,
        shippingAddress: `${customerAddr.streetAddress}, ${customerAddr.ward}, ${customerAddr.district}, ${customerAddr.province}`,
        items: {
          create: [
            {
              variantId: v2.id,
              productName: v2.name,
              sku: v2.sku,
              variantDescription: `${v2.color ?? ''} · ${v2.material ?? ''}`,
              imageUrl: 'https://images.unsplash.com/photo-1533090481720-856c6e3c1fdc?auto=format&fit=crop&w=1000&q=80',
              unitPrice: v2.price,
              quantity: 1,
              subtotal: v2.price,
            },
          ],
        },
        payments: {
          create: [
            {
              paymentMethod: 'MOCK_ONLINE',
              transactionCode: 'MOCK-20261202-002',
              amount: v2.price + 150000,
              status: 'PAID',
              paidAt: new Date(),
            },
          ],
        },
        statusHistory: {
          create: [
            { changedBy: customerUser.id, oldStatus: null, newStatus: 'PENDING', note: 'Thanh toán trực tuyến thành công, chờ xác nhận' },
          ],
        },
      },
    });

    await prisma.supportTicket.create({
      data: {
        customerId: customerUser.id,
        orderId: completedOrder.id,
        category: 'PRODUCT',
        subject: 'Tư vấn kích thước sofa phù hợp phòng khách 18m2',
        message: 'Mình muốn hỏi sofa Hollis bản 220cm đặt phòng ngang 3.2m có bị chật lối đi không ạ?',
        status: 'OPEN',
      },
    });
  }

  await seedExtra30Products(prisma);
  await seedExpandCatalog(prisma);
  await syncVerifiedImages(prisma);
  await seedAccountsAndReviews(prisma);
  await repriceCatalog(prisma);
  console.log('FurniHome seed completed successfully!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
