import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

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
