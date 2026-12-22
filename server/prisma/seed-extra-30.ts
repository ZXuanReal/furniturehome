import { PrismaClient } from '@prisma/client';

export async function seedExtra30Products(prisma: PrismaClient) {
  const adminUser = await prisma.user.findUnique({ where: { email: 'admin@furnihome.vn' } });
  const categories = await prisma.category.findMany();
  const brands = await prisma.brand.findMany();
  const styles = await prisma.style.findMany();

  const catBySlug = new Map(categories.map((c) => [c.slug, c.id]));
  const brandBySlug = new Map(brands.map((b) => [b.slug, b.id]));
  const styleBySlug = new Map(styles.map((s) => [s.slug, s.id]));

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

  const extraProducts = [
    // === 1. SOFA (+2 -> tổng 5 mẫu Sofa) ===
    {
      name: 'Sofa Vải Nhung Gân Verona 3 Chỗ',
      slug: 'sofa-vai-nhung-gan-verona-3-cho',
      categoryId: subSofa,
      brandId: bAtelier,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Sofa bọc vải nhung gân Corduroy mềm ấm với tay vịn bản lớn bo tròn hiện đại, thích hợp phòng khách chung cư 20–28m2.',
      specifications: { Khung: 'Gỗ thông sấy kết hợp lò xo sóng', 'Vỏ bọc': 'Nhung gân Corduroy chống bám bụi' },
      styleIds: [sModern, sScandi],
      images: [
        { url: 'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1774280918099-599d2647621c?auto=format&fit=crop&w=1000&q=80', isPrimary: false },
      ],
      variants: [
        { sku: 'SF-VER-SG-230', color: 'Xanh Bơ Lì', colorHex: '#8C9B83', material: 'Nhung Gân', widthCm: 230, depthCm: 94, heightCm: 80, price: 15900000, originalPrice: 17900000, stockQuantity: 8, minStockLevel: 3 },
        { sku: 'SF-VER-BE-230', color: 'Kem Sữa', colorHex: '#EAE3D5', material: 'Nhung Gân', widthCm: 230, depthCm: 94, heightCm: 80, price: 15900000, originalPrice: null, stockQuantity: 5, minStockLevel: 3 },
      ],
    },
    {
      name: 'Sofa Giường Thông Minh Gấp Gọn Oslo',
      slug: 'sofa-giuong-thong-minh-oslo',
      categoryId: subSofa,
      brandId: bNordic,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Sofa 2 trong 1 chuyển đổi thành giường ngủ 140×195 cm chỉ trong 10 giây với bản lề thép trợ lực.',
      specifications: { 'Chức năng': '3 nấc ngả lưng + kéo thành giường', 'Đệm': 'Mút ép K43 chống xẹp lún' },
      styleIds: [sMinimal, sScandi],
      images: [
        { url: 'https://images.unsplash.com/photo-1788396408394-b8e46d19272c?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'SB-OSL-GR-195', color: 'Xám Đá', colorHex: '#7B7D7D', material: 'Vải Bố', widthCm: 195, depthCm: 92, heightCm: 84, price: 9800000, originalPrice: 11200000, stockQuantity: 14, minStockLevel: 4 },
        { sku: 'SB-OSL-NV-195', color: 'Xanh Navy', colorHex: '#2E4057', material: 'Vải Bố', widthCm: 195, depthCm: 92, heightCm: 84, price: 9800000, originalPrice: null, stockQuantity: 7, minStockLevel: 4 },
      ],
    },

    // === 2. GHẾ THƯ GIÃN (+3 -> tổng 4 mẫu Ghế thư giãn) ===
    {
      name: 'Ghế Thư Giãn Mây Đan Tự Nhiên Bali',
      slug: 'ghe-thu-gian-may-dan-bali',
      categoryId: subSofa,
      brandId: bKanso,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Khung gỗ tần bì kết hợp lưới mây mắt cáo thủ công thoáng mát và nệm ngồi bông linen tháo rời.',
      specifications: { Khung: 'Gỗ tần bì sơn mờ giữ vân', 'Lưng tựa': 'Mây tự nhiên đan mắt cáo' },
      styleIds: [sJapandi, sScandi],
      images: [
        { url: 'https://images.unsplash.com/photo-1606744837616-56c9a5c6a6eb?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'AC-BAL-NA-68', color: 'Mây Tự Nhiên', colorHex: '#D5B88E', material: 'Gỗ tần bì & Mây', widthCm: 68, depthCm: 74, heightCm: 78, price: 5400000, originalPrice: 6100000, stockQuantity: 12, minStockLevel: 4 },
      ],
    },
    {
      name: 'Ghế Bành Bọc Da Lộn Cognac Lounge',
      slug: 'ghe-banh-da-lon-cognac-lounge',
      categoryId: subSofa,
      brandId: bAtelier,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Ghế bành dáng rộng tựa lưng sâu ôm trọn cơ thể, chất liệu da lộn Microfiber bền màu cùng chân xoay hợp kim.',
      specifications: { 'Chân ghế': 'Thép sơn đen xoay 360°', 'Đệm': 'Lông vũ nhân tạo kết hợp foam' },
      styleIds: [sModern],
      images: [
        { url: 'https://images.unsplash.com/photo-1583309600587-b80b20aa2983?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'AC-COG-BR-82', color: 'Nâu Da Bò', colorHex: '#9C5935', material: 'Da Lộn & Kim loại', widthCm: 82, depthCm: 84, heightCm: 80, price: 8900000, originalPrice: 9900000, stockQuantity: 6, minStockLevel: 2 },
        { sku: 'AC-COG-OL-82', color: 'Xanh Rêu', colorHex: '#4F5D4E', material: 'Nhung Lì & Kim loại', widthCm: 82, depthCm: 84, heightCm: 80, price: 8600000, originalPrice: null, stockQuantity: 8, minStockLevel: 2 },
      ],
    },
    {
      name: 'Ghế Đọc Sách Bập Bênh Gỗ Sồi Soren',
      slug: 'ghe-doc-sach-bap-benh-soren',
      categoryId: subSofa,
      brandId: bNordic,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Ghế bập bênh nhịp lắc êm nhẹ giúp thư giãn đọc sách hoặc ru bé ngủ, đi kèm gối tựa cổ rời.',
      specifications: { 'Góc lắc': '15° cân bằng chống lật sau', 'Tải trọng': '130 kg' },
      styleIds: [sScandi, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1567538096630-e0c55bd6374c?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'RC-SOR-BE-70', color: 'Kem & Sồi', colorHex: '#E5DEC9', material: 'Gỗ sồi & Vải nỉ', widthCm: 70, depthCm: 88, heightCm: 92, price: 6200000, originalPrice: null, stockQuantity: 9, minStockLevel: 3 },
      ],
    },

    // === 3. BÀN TRÀ (+2 -> tổng 4 mẫu Bàn trà) ===
    {
      name: 'Bàn Trà Chữ Nhật Gỗ Sồi Có Kệ Tạp Chí Niva',
      slug: 'ban-tra-chu-nhat-niva-go-soi',
      categoryId: subCoffee,
      brandId: bNordic,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Bàn trà hai tầng có mặt dưới nan gỗ thoáng đặt sách, tạp chí hoặc khay trà gọn gàng.',
      specifications: { 'Chất liệu': 'Gỗ sồi Nga tẩm sấy chống cong vênh', 'Bo góc': 'R15 an toàn trẻ nhỏ' },
      styleIds: [sScandi, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1533090161767-e6ffed986c88?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'CT-NIV-110-OA', color: 'Sồi Tự Nhiên', colorHex: '#C6A67D', material: 'Gỗ sồi', widthCm: 110, depthCm: 55, heightCm: 42, price: 4200000, originalPrice: 4800000, stockQuantity: 15, minStockLevel: 4 },
        { sku: 'CT-NIV-125-WA', color: 'Nâu Óc Chó', colorHex: '#684B39', material: 'Gỗ óc chó', widthCm: 125, depthCm: 60, heightCm: 42, price: 4950000, originalPrice: null, stockQuantity: 9, minStockLevel: 4 },
      ],
    },
    {
      name: 'Bàn Trà Kính Cường Lực Khung Gỗ Ash Vega',
      slug: 'ban-tra-kinh-cuong-luc-vega',
      categoryId: subCoffee,
      brandId: bAtelier,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Mặt kính cường lực trà khói dày 10 mm giúp không gian phòng khách nhỏ cảm giác rộng rãi và nhẹ nhàng hơn.',
      specifications: { 'Mặt kính': 'Kính cường lực màu trà khói 10 mm', 'Chân bàn': 'Gỗ tần bì ghép mộng tam giác' },
      styleIds: [sModern, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1532372320572-cda25653a26d?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'CT-VEG-95-SM', color: 'Kính Trà & Tần Bì', colorHex: '#9E856C', material: 'Kính & Gỗ tần bì', widthCm: 95, depthCm: 95, heightCm: 38, price: 5100000, originalPrice: 5700000, stockQuantity: 10, minStockLevel: 3 },
      ],
    },

    // === 4. KỆ TIVI (+3 -> tổng 4 mẫu Kệ Tivi) ===
    {
      name: 'Kệ Tivi Gỗ Óc Chó Đan Mây Rattan',
      slug: 'ke-tivi-go-oc-cho-dan-may-rattan',
      categoryId: subCoffee,
      brandId: bKanso,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Kệ tivi 2 cánh trượt mây mắt cáo giúp thiết bị phát Wi-Fi và điều khiển từ xa hoạt động bình thường ngay cả khi đóng cửa tủ.',
      specifications: { 'Phù hợp TV': '50 – 85 inch', 'Cánh tủ': 'Mây tự nhiên đan thủ công' },
      styleIds: [sJapandi, sScandi],
      images: [
        { url: 'https://images.unsplash.com/photo-1697458096076-f932b4f1cf28?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'TV-RAT-180-WA', color: 'Nâu Óc Chó', colorHex: '#6B4C38', material: 'Gỗ óc chó & Mây', widthCm: 180, depthCm: 42, heightCm: 48, price: 9600000, originalPrice: 10800000, stockQuantity: 7, minStockLevel: 2 },
        { sku: 'TV-RAT-210-OA', color: 'Vàng Sồi', colorHex: '#C7A579', material: 'Gỗ sồi & Mây', widthCm: 210, depthCm: 42, heightCm: 48, price: 10900000, originalPrice: null, stockQuantity: 4, minStockLevel: 2 },
      ],
    },
    {
      name: 'Kệ Tivi Treo Tường Tối Giản Floating Line',
      slug: 'ke-tivi-treo-tuong-floating-line',
      categoryId: subCoffee,
      brandId: bAtelier,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Kệ tivi gắn tường không chân giải phóng hoàn toàn mặt sàn cho robot hút bụi và mở rộng chiều sâu thị giác.',
      specifications: { 'Chất liệu': 'MDF lõi xanh chống ẩm An Cường phủ Laminate', 'Tải trọng treo': '65 kg với tắc kê chuyên dụng' },
      styleIds: [sMinimal, sModern],
      images: [
        { url: 'https://images.unsplash.com/photo-1776673688060-68433e0f7e9b?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'TV-FLT-160-WH', color: 'Trắng Mờ', colorHex: '#F0EFEA', material: 'Gỗ MDF Laminate', widthCm: 160, depthCm: 35, heightCm: 32, price: 4850000, originalPrice: 5400000, stockQuantity: 13, minStockLevel: 3 },
        { sku: 'TV-FLT-200-WH', color: 'Trắng & Sồi', colorHex: '#E5DDD0', material: 'Gỗ MDF Laminate', widthCm: 200, depthCm: 35, heightCm: 32, price: 5650000, originalPrice: null, stockQuantity: 9, minStockLevel: 3 },
      ],
    },
    {
      name: 'Kệ Tivi Khung Sắt Công Nghiệp Loft',
      slug: 'ke-tivi-khung-sat-cong-nghiep-loft',
      categoryId: subCoffee,
      brandId: bAtelier,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Kết hợp mặt gỗ tần bì dày 25 mm và khung thép hộp sơn tĩnh điện khỏe khoắn, phù hợp căn hộ phong cách Industrial.',
      specifications: { Khung: 'Thép hộp 25×25 mm sơn tĩnh điện', 'Khoang chứa': '2 hộc mở đặt đầu thu/loa soundbar' },
      styleIds: [sModern],
      images: [
        { url: 'https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'TV-LOF-150-BK', color: 'Đen & Gỗ Nâu', colorHex: '#564234', material: 'Gỗ & Kim loại', widthCm: 150, depthCm: 40, heightCm: 52, price: 5200000, originalPrice: null, stockQuantity: 11, minStockLevel: 3 },
      ],
    },

    // === 5. GIƯỜNG NGỦ (+2 -> tổng 4 mẫu Giường ngủ) ===
    {
      name: 'Giường Ngủ Gỗ Sồi Có Hộc Kéo Thông Minh Tada',
      slug: 'giuong-ngu-hoc-keo-thong-minh-tada',
      categoryId: subBed,
      brandId: bNordic,
      warrantyMonths: 36,
      isFeatured: true,
      description: 'Tích hợp 4 ngăn kéo lớn ở hai bên gầm giường giúp tăng thêm không gian lưu trữ chăn ga gối cho phòng ngủ chung cư.',
      specifications: { 'Lưu trữ': '4 hộc kéo bánh xe trượt độc lập', 'Nệm tương thích': '160×200 cm hoặc 180×200 cm' },
      styleIds: [sScandi, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1647949849240-143a5da605ca?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'BD-TAD-160-OA', color: 'Sồi Tự Nhiên', colorHex: '#C7A982', material: 'Gỗ sồi', widthCm: 168, depthCm: 208, heightCm: 98, price: 14900000, originalPrice: 16500000, stockQuantity: 7, minStockLevel: 2 },
        { sku: 'BD-TAD-180-OA', color: 'Sồi Tự Nhiên', colorHex: '#C7A982', material: 'Gỗ sồi', widthCm: 188, depthCm: 208, heightCm: 98, price: 16400000, originalPrice: null, stockQuantity: 5, minStockLevel: 2 },
      ],
    },
    {
      name: 'Giường Ngủ Đầu Mây Cổ Điển Hiện Đại Siena',
      slug: 'giuong-ngu-dau-may-siena',
      categoryId: subBed,
      brandId: bKanso,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Tựa đầu giường bo vòm đan mây mắt cáo thoáng khí kết hợp khung gỗ tần bì ấm áp.',
      specifications: { 'Đầu giường': 'Gỗ tần bì uốn cong + mây tự nhiên', 'Vạt giường': 'Nan gỗ thông chịu lực 350 kg' },
      styleIds: [sJapandi, sScandi],
      images: [
        { url: 'https://images.unsplash.com/photo-1723641286498-8f8b9dda1765?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'BD-SIE-160-AS', color: 'Tần Bì & Mây', colorHex: '#D1B692', material: 'Gỗ tần bì & Mây', widthCm: 168, depthCm: 210, heightCm: 112, price: 12900000, originalPrice: 14200000, stockQuantity: 6, minStockLevel: 2 },
      ],
    },

    // === 6. TỦ QUẦN ÁO (+2 -> tổng 3 mẫu Tủ quần áo) ===
    {
      name: 'Tủ Quần Áo 4 Cánh Mở Kính Sọc Alma',
      slug: 'tu-quan-ao-4-canh-alma',
      categoryId: subBed,
      brandId: bAtelier,
      warrantyMonths: 36,
      isFeatured: false,
      description: 'Tủ áo 4 cánh sang trọng tích hợp 2 cánh kính sọc mờ kèm đèn LED cảm biến tự bật khi mở tủ.',
      specifications: { 'Phụ kiện': 'Bản lề giảm chấn Blum & đèn LED cảm biến', 'Số khoang': '2 khoang treo + 4 hộc gấp' },
      styleIds: [sModern, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1782730951536-d81badeca960?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'WD-ALM-180-WH', color: 'Trắng Kem', colorHex: '#EFECE6', material: 'Gỗ & Kính cường lực', widthCm: 180, depthCm: 58, heightCm: 220, price: 19800000, originalPrice: 22000000, stockQuantity: 4, minStockLevel: 2 },
        { sku: 'WD-ALM-200-GR', color: 'Xám Đá', colorHex: '#888B8D', material: 'Gỗ & Kính cường lực', widthCm: 200, depthCm: 58, heightCm: 220, price: 21500000, originalPrice: null, stockQuantity: 3, minStockLevel: 2 },
      ],
    },
    {
      name: 'Tủ Quần Áo Mở Khung Gỗ Thông Tối Giản Aria',
      slug: 'tu-quan-ao-mo-aria-go-thong',
      categoryId: subBed,
      brandId: bNordic,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Kệ treo quần áo dạng mở tiết kiệm chi phí và không gian cho phòng ngủ nhỏ hoặc homestay.',
      specifications: { 'Thanh treo': 'Gỗ thông chịu tải 40 kg', 'Kèm theo': '2 ngăn kéo dưới đựng đồ lót/tất' },
      styleIds: [sScandi, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1558997519-83ea9252edf8?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'WD-ARI-110-NA', color: 'Thông Tự Nhiên', colorHex: '#DFC5A0', material: 'Gỗ thông tự nhiên', widthCm: 110, depthCm: 48, heightCm: 175, price: 4650000, originalPrice: 5200000, stockQuantity: 12, minStockLevel: 4 },
      ],
    },

    // === 7. TAB ĐẦU GIƯỜNG (+2 -> tổng 3 mẫu Tab đầu giường) ===
    {
      name: 'Tab Đầu Giường Tròn 2 Tầng Kengo',
      slug: 'tab-dau-giuong-tron-kengo',
      categoryId: subBed,
      brandId: bKanso,
      warrantyMonths: 12,
      isFeatured: false,
      description: 'Tab đầu giường dáng trụ tròn bo cong không góc nhọn với khoang cửa lùa nan gỗ kiểu Nhật.',
      specifications: { 'Đường kính': '42 cm', 'Chiều cao': '50 cm bằng mặt nệm tiêu chuẩn' },
      styleIds: [sJapandi, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'NS-KEN-42-WA', color: 'Nâu Óc Chó', colorHex: '#634634', material: 'Gỗ óc chó', widthCm: 42, depthCm: 42, heightCm: 50, price: 2850000, originalPrice: 3200000, stockQuantity: 14, minStockLevel: 4 },
        { sku: 'NS-KEN-42-OA', color: 'Sồi Sáng', colorHex: '#CBAE87', material: 'Gỗ sồi', widthCm: 42, depthCm: 42, heightCm: 50, price: 2650000, originalPrice: null, stockQuantity: 10, minStockLevel: 4 },
      ],
    },
    {
      name: 'Tab Đầu Giường Khung Kim Loại Kính Sọc Lyra',
      slug: 'tab-dau-giuong-kinh-soc-lyra',
      categoryId: subBed,
      brandId: bAtelier,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Kết hợp thép sơn tĩnh điện mảnh và ngăn tủ kính sọc mờ mang lại vẻ tinh tế hiện đại cho phòng ngủ.',
      specifications: { Khung: 'Thép sơn tĩnh điện trắng kem / đen', 'Cánh tủ': 'Kính sọc mờ cường lực' },
      styleIds: [sModern, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1597721265582-743a2430d036?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'NS-LYR-45-WH', color: 'Trắng Sứ', colorHex: '#F0EFEA', material: 'Kim loại & Kính', widthCm: 45, depthCm: 38, heightCm: 54, price: 2290000, originalPrice: null, stockQuantity: 16, minStockLevel: 5 },
      ],
    },

    // === 8. BÀN ĂN (+2 -> tổng 4 mẫu Bàn ăn) ===
    {
      name: 'Bàn Ăn Kéo Dài Thông Minh Extend Gỗ Tần Bì',
      slug: 'ban-an-keo-dai-extend-go-tan-bi',
      categoryId: subDining,
      brandId: bNordic,
      warrantyMonths: 24,
      isFeatured: true,
      description: 'Bàn ăn mở rộng chiều dài từ 140 cm lên 200 cm chỉ với một thao tác trượt ray hợp kim, đáp ứng 4–8 khách linh hoạt.',
      specifications: { 'Kích thước mở rộng': '140 cm → 200 cm', 'Ray trượt': 'Hợp kim nhôm tải trọng 80 kg' },
      styleIds: [sScandi, sModern],
      images: [
        { url: 'https://images.unsplash.com/photo-1530018607912-eff2daa1bac4?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'DT-EXT-140-AS', color: 'Tần Bì Tự Nhiên', colorHex: '#CEB089', material: 'Gỗ tần bì', widthCm: 140, depthCm: 85, heightCm: 75, price: 12900000, originalPrice: 14500000, stockQuantity: 6, minStockLevel: 2 },
      ],
    },
    {
      name: 'Bàn Ăn Gỗ Óc Chó Chân Chữ A Walnut Haven',
      slug: 'ban-an-go-oc-cho-walnut-haven',
      categoryId: subDining,
      brandId: bKanso,
      warrantyMonths: 36,
      isFeatured: false,
      description: 'Mặt bàn gỗ óc chó vân tự nhiên dày 35 mm kết hợp chân chữ A vát cạnh vững chãi, tâm điểm ấm cúng của phòng ăn gia đình.',
      specifications: { 'Sức chứa': '6–8 người', 'Hoàn thiện': 'Sơn PU mờ 5 lớp chống thấm' },
      styleIds: [sJapandi, sModern],
      images: [
        { url: 'https://images.unsplash.com/photo-1789758489863-025070bc5b75?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'DT-WHV-180-WA', color: 'Nâu Óc Chó', colorHex: '#5E4232', material: 'Gỗ óc chó', widthCm: 180, depthCm: 90, heightCm: 75, price: 15800000, originalPrice: 17500000, stockQuantity: 5, minStockLevel: 2 },
        { sku: 'DT-WHV-210-WA', color: 'Nâu Óc Chó', colorHex: '#5E4232', material: 'Gỗ óc chó', widthCm: 210, depthCm: 95, heightCm: 75, price: 18200000, originalPrice: null, stockQuantity: 3, minStockLevel: 2 },
      ],
    },

    // === 9. GHẾ ĂN (+2 -> tổng 3 mẫu Ghế ăn) ===
    {
      name: 'Ghế Ăn Bọc Da Chân Sắt Mảnh Monza',
      slug: 'ghe-an-boc-da-monza',
      categoryId: subDining,
      brandId: bAtelier,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Ghế ăn đệm mút bọc da PU chống bám bẩn, dễ lau sạch vết thức ăn cùng dáng lưng uốn cong thoải mái.',
      specifications: { 'Chân ghế': 'Thép ống côn sơn đen mờ', 'Đệm ngồi': 'Da PU chống thấm cao cấp' },
      styleIds: [sModern, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1769987030170-6090978e06cb?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'DC-MON-CA', color: 'Nâu Da Bò', colorHex: '#A66642', material: 'Da & Kim loại', widthCm: 49, depthCm: 54, heightCm: 79, price: 1650000, originalPrice: 1900000, stockQuantity: 28, minStockLevel: 8 },
        { sku: 'DC-MON-GR', color: 'Xám Nhạt', colorHex: '#A7A9AC', material: 'Da & Kim loại', widthCm: 49, depthCm: 54, heightCm: 79, price: 1650000, originalPrice: null, stockQuantity: 20, minStockLevel: 8 },
      ],
    },
    {
      name: 'Ghế Ăn Gỗ Sồi Tựa Lưng Bọc Vải Linen Hiro',
      slug: 'ghe-an-go-soi-boc-linen-hiro',
      categoryId: subDining,
      brandId: bKanso,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Thiết kế thấp thanh lịch kiểu Nhật với bản tựa lưng rộng ôm vai và mặt đệm vải linen thoáng mát.',
      specifications: { Khung: 'Gỗ sồi tự nhiên ghép mộng', 'Mặt ngồi': 'Vải linen pha cotton' },
      styleIds: [sJapandi, sScandi],
      images: [
        { url: 'https://images.unsplash.com/photo-1652014729359-fd2744b5a4da?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'DC-HIR-BE', color: 'Be & Sồi', colorHex: '#D8CDB9', material: 'Gỗ sồi & Vải linen', widthCm: 52, depthCm: 50, heightCm: 74, price: 2490000, originalPrice: null, stockQuantity: 22, minStockLevel: 6 },
      ],
    },

    // === 10. BÀN LÀM VIỆC (+2 -> tổng 4 mẫu Bàn làm việc) ===
    {
      name: 'Bàn Làm Việc Góc Chữ L Tối Ưu Góc Phòng L-Space',
      slug: 'ban-lam-viec-chu-l-space',
      categoryId: subDesk,
      brandId: bAtelier,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Bàn chữ L rộng rãi đặt được 2 màn hình máy tính, máy in và góc viết ghi chép độc lập.',
      specifications: { 'Góc xoay': 'Lắp đảo chiều trái/phải tùy không gian', 'Khung': 'Thép sơn tĩnh điện chịu lực 120 kg' },
      styleIds: [sModern, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1766330977451-de1b64b5e641?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'DK-LSP-150-BK', color: 'Óc Chó & Đen', colorHex: '#634836', material: 'Gỗ & Kim loại', widthCm: 150, depthCm: 120, heightCm: 75, price: 5400000, originalPrice: 6100000, stockQuantity: 10, minStockLevel: 3 },
      ],
    },
    {
      name: 'Bàn Học & Làm Việc Gỗ Sồi Có Giá Sách Liền Bàn',
      slug: 'ban-lam-viec-lien-gia-sach-scandi',
      categoryId: subDesk,
      brandId: bNordic,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Thiết kế tích hợp kệ sách 2 tầng phía trên mặt bàn, tối ưu cho phòng ngủ nhỏ hoặc góc học tập sinh viên.',
      specifications: { 'Chất liệu': 'Gỗ sồi kết hợp MDF phủ veneer sồi', 'Tiện ích': 'Lỗ đi dây gọn gàng' },
      styleIds: [sScandi, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1518455027359-f3f8164ba6bd?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'DK-SCL-110-OA', color: 'Sồi Sáng', colorHex: '#C8A981', material: 'Gỗ sồi', widthCm: 110, depthCm: 58, heightCm: 118, price: 4250000, originalPrice: 4700000, stockQuantity: 14, minStockLevel: 4 },
      ],
    },

    // === 11. GHẾ VĂN PHÒNG (+2 -> tổng 3 mẫu Ghế văn phòng) ===
    {
      name: 'Ghế Làm Việc Bọc Nỉ Chân Xoay Studio Soft',
      slug: 'ghe-lam-viec-boc-ni-studio-soft',
      categoryId: subDesk,
      brandId: bNordic,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Thay thế vẻ thô cứng của ghế văn phòng truyền thống bằng thiết kế bọc nỉ ấm áp phù hợp không gian nhà ở.',
      specifications: { 'Điều chỉnh': 'Nâng hạ chiều cao 44–54 cm', 'Bánh xe': 'Bọc PU chống trầy sàn gỗ' },
      styleIds: [sScandi, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1761818645928-47e5dad8ec76?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'OC-STU-BE', color: 'Be Yến Mạch', colorHex: '#DFD6C7', material: 'Vải Nỉ & Kim loại', widthCm: 60, depthCm: 58, heightCm: 86, price: 3250000, originalPrice: 3700000, stockQuantity: 16, minStockLevel: 4 },
        { sku: 'OC-STU-OL', color: 'Xanh Olive', colorHex: '#515A49', material: 'Vải Nỉ & Kim loại', widthCm: 60, depthCm: 58, heightCm: 86, price: 3250000, originalPrice: null, stockQuantity: 10, minStockLevel: 4 },
      ],
    },
    {
      name: 'Ghế Giám Đốc Bọc Da Microfiber Executive Pro',
      slug: 'ghe-giam-doc-executive-pro',
      categoryId: subDesk,
      brandId: bAtelier,
      warrantyMonths: 36,
      isFeatured: false,
      description: 'Ghế lưng cao bọc da cao cấp, khung tay vịn nhôm đúc nguyên khối và cơ chế ngả thư giãn 140° kèm gác chân ẩn.',
      specifications: { 'Chất liệu': 'Da Microfiber thoáng khí', 'Chân xoay': 'Hợp kim nhôm đúc 5 chấu' },
      styleIds: [sModern],
      images: [
        { url: 'https://images.unsplash.com/photo-1580480055273-228ff5388ef8?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'OC-EXE-BR', color: 'Nâu Bò Đậm', colorHex: '#6F4730', material: 'Da & Hợp kim nhôm', widthCm: 68, depthCm: 70, heightCm: 126, price: 7900000, originalPrice: 8900000, stockQuantity: 7, minStockLevel: 2 },
      ],
    },

    // === 12. KỆ SÁCH (+2 -> tổng 3 mẫu Kệ sách) ===
    {
      name: 'Kệ Sách Ngang Thấp Gỗ Sồi Kubo 8 Ô',
      slug: 'ke-sach-ngang-thap-kubo-8-o',
      categoryId: subDesk,
      brandId: bKanso,
      warrantyMonths: 24,
      isFeatured: false,
      description: 'Kệ chia 8 ô vuông cân đối dùng lưu trữ sách, đĩa than hoặc làm vách ngăn ước lệ giữa phòng khách và bếp.',
      specifications: { 'Kích thước ô': '33 × 33 cm (vừa bìa hồ sơ & đĩa vinyl)', 'Chịu tải': '25 kg mỗi đợt' },
      styleIds: [sJapandi, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1768573263829-483ffb02c81d?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'BK-KUB-145-OA', color: 'Sồi Tự Nhiên', colorHex: '#C7A982', material: 'Gỗ sồi', widthCm: 145, depthCm: 36, heightCm: 78, price: 6400000, originalPrice: 7100000, stockQuantity: 9, minStockLevel: 3 },
      ],
    },
    {
      name: 'Kệ Sách Chữ A Tựa Tường Dáng Mảnh Ladder',
      slug: 'ke-sach-chu-a-ladder',
      categoryId: subDesk,
      brandId: bNordic,
      warrantyMonths: 18,
      isFeatured: false,
      description: 'Kệ thang 4 tầng mở rộng dần xuống dưới, chiếm ít diện tích mặt sàn cho góc phòng ngủ hoặc ban công.',
      specifications: { 'Số tầng': '4 tầng kích thước tăng dần', 'Lắp đặt': 'Vít cố định nhẹ vào tường' },
      styleIds: [sScandi, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1594620302200-9a762244a156?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'BK-LAD-65-WH', color: 'Trắng & Sồi', colorHex: '#EAE5DC', material: 'Gỗ sồi', widthCm: 65, depthCm: 38, heightCm: 160, price: 3150000, originalPrice: null, stockQuantity: 13, minStockLevel: 4 },
      ],
    },

    // === 13. ĐÈN TRANG TRÍ (+2 -> tổng 4 mẫu Đèn) ===
    {
      name: 'Đèn Thả Trần Chao Kim Loại Tối Giản Bell',
      slug: 'den-tha-tran-chao-kim-loai-bell',
      categoryId: catDecor,
      brandId: bAtelier,
      warrantyMonths: 12,
      isFeatured: false,
      description: 'Đèn thả bàn ăn hoặc quầy bar bếp với chao nhôm sơn tĩnh điện mịn và mặt trong phản quang dịu mắt.',
      specifications: { 'Đường kính chao': '38 cm', 'Dây thả': 'Điều chỉnh độ dài tối đa 150 cm' },
      styleIds: [sScandi, sModern],
      images: [
        { url: 'https://images.unsplash.com/photo-1545552663-0eb050bb04c3?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
        { url: 'https://images.unsplash.com/photo-1596900749995-57cec6ddb861?auto=format&fit=crop&w=1000&q=80', isPrimary: false },
      ],
      variants: [
        { sku: 'PL-BEL-38-WH', color: 'Trắng Mờ', colorHex: '#EFEFEF', material: 'Hợp kim nhôm', widthCm: 38, depthCm: 38, heightCm: 28, price: 1650000, originalPrice: 1950000, stockQuantity: 20, minStockLevel: 5 },
        { sku: 'PL-BEL-38-BK', color: 'Đen Nhám', colorHex: '#242424', material: 'Hợp kim nhôm', widthCm: 38, depthCm: 38, heightCm: 28, price: 1650000, originalPrice: null, stockQuantity: 15, minStockLevel: 5 },
      ],
    },
    {
      name: 'Đèn Bàn Nấm Thủy Tinh Opal Glow',
      slug: 'den-ban-nam-thuy-tinh-opal-glow',
      categoryId: catDecor,
      brandId: bAtelier,
      warrantyMonths: 12,
      isFeatured: true,
      description: 'Đèn ngủ dáng nấm biểu tượng làm từ thủy tinh thổi đục tán sáng 360° không chói mắt, có chiết áp tăng giảm độ sáng.',
      specifications: { 'Chất liệu': 'Thủy tinh Opal thổi thủ công', 'Điều chỉnh': 'Dimmer xoay chỉnh 3 mức sáng' },
      styleIds: [sModern, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1793022072280-4a43f74f9190?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'TL-OPA-28-WH', color: 'Trắng Sữa Opal', colorHex: '#F7F5F0', material: 'Thủy tinh Opal', widthCm: 28, depthCm: 28, heightCm: 34, price: 1890000, originalPrice: 2200000, stockQuantity: 18, minStockLevel: 5 },
      ],
    },

    // === 14. THẢM TRẢI SÀN (+2 -> tổng 3 mẫu Thảm) ===
    {
      name: 'Thảm Sợi Đay Tự Nhiên Dệt Tròn Jute Circle',
      slug: 'tham-soi-day-det-tron-jute',
      categoryId: catDecor,
      brandId: bKanso,
      warrantyMonths: 12,
      isFeatured: false,
      description: 'Thảm tròn bện từ sợi đay hữu cơ mang lại kết cấu mộc mạc, thích hợp đặt dưới bàn ăn tròn hoặc góc ghế thư giãn.',
      specifications: { 'Đường kính': '160 cm / 200 cm', 'Chất liệu': '100% sợi đay tự nhiên phân hủy sinh học' },
      styleIds: [sJapandi, sScandi],
      images: [
        { url: 'https://images.unsplash.com/photo-1600166898405-da9535204843?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'RG-JUT-160', color: 'Đay Vàng Tự Nhiên', colorHex: '#CBB187', material: 'Sợi đay tự nhiên', widthCm: 160, depthCm: 160, heightCm: 1.0, price: 1850000, originalPrice: 2150000, stockQuantity: 16, minStockLevel: 4 },
        { sku: 'RG-JUT-200', color: 'Đay Vàng Tự Nhiên', colorHex: '#CBB187', material: 'Sợi đay tự nhiên', widthCm: 200, depthCm: 200, heightCm: 1.0, price: 2450000, originalPrice: null, stockQuantity: 9, minStockLevel: 3 },
      ],
    },
    {
      name: 'Thảm Lông Ngắn Họa Tiết Hình Học Berber',
      slug: 'tham-long-ngan-berber-hinh-hoc',
      categoryId: catDecor,
      brandId: bNordic,
      warrantyMonths: 12,
      isFeatured: false,
      description: 'Thảm dệt lông ngắn êm chân không rụng lông, họa tiết đường kẻ tối giản giúp tạo điểm nhấn nhẹ cho phòng khách.',
      specifications: { 'Chiều cao sợi': '15 mm mềm mịn', 'Mặt đáy': 'Dệt cotton chống trượt' },
      styleIds: [sScandi, sMinimal],
      images: [
        { url: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=1000&q=80', isPrimary: true },
      ],
      variants: [
        { sku: 'RG-BER-160-IV', color: 'Kem Kẻ Nâu', colorHex: '#EFEAE0', material: 'Sợi Polypropylene & Cotton', widthCm: 160, depthCm: 230, heightCm: 1.5, price: 2650000, originalPrice: 2950000, stockQuantity: 12, minStockLevel: 4 },
        { sku: 'RG-BER-200-IV', color: 'Kem Kẻ Nâu', colorHex: '#EFEAE0', material: 'Sợi Polypropylene & Cotton', widthCm: 200, depthCm: 290, heightCm: 1.5, price: 3650000, originalPrice: null, stockQuantity: 6, minStockLevel: 3 },
      ],
    },
  ];

  let insertedCount = 0;

  for (const p of extraProducts) {
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) continue;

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

    insertedCount += 1;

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
              referenceType: 'SEED_EXTRA_30',
              reason: 'Nhập kho đợt bổ sung 30 sản phẩm đa dạng',
            },
          });
        }
      }
    }
  }

  console.log(`Seeded ${insertedCount} new extra products (skipped existing).`);
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedExtra30Products(prisma)
    .catch((err) => {
      console.error('Extra seed error:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
