import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const ADMIN_ACCOUNTS = [
  {
    fullName: 'Phạm Khánh Linh (Admin)',
    email: 'admin.linh@furnihome.vn',
    phone: '0901000011',
  },
  {
    fullName: 'Võ Đức Duy (Admin)',
    email: 'admin.duy@furnihome.vn',
    phone: '0901000012',
  },
  {
    fullName: 'Đặng Thu Trang (Admin)',
    email: 'admin.trang@furnihome.vn',
    phone: '0901000013',
  },
];

const CUSTOMER_ACCOUNTS = [
  {
    fullName: 'Nguyễn Minh Thư',
    email: 'khach1.minhthu@furnihome.vn',
    phone: '0902000001',
    province: 'TP. Hồ Chí Minh',
    district: 'Quận 7',
    ward: 'Phường Tân Phú',
    streetAddress: '108 Nguyễn Lương Bằng',
  },
  {
    fullName: 'Trần Tuấn Anh',
    email: 'khach2.tuananh@furnihome.vn',
    phone: '0902000002',
    province: 'Hà Nội',
    district: 'Quận Cầu Giấy',
    ward: 'Phường Dịch Vọng',
    streetAddress: '24 Trần Thái Tông',
  },
  {
    fullName: 'Lê Ngọc Ánh',
    email: 'khach3.ngocanh@furnihome.vn',
    phone: '0902000003',
    province: 'Đà Nẵng',
    district: 'Quận Hải Châu',
    ward: 'Phường Hòa Thuận Tây',
    streetAddress: '56 Nguyễn Hữu Thọ',
  },
  {
    fullName: 'Phạm Quốc Huy',
    email: 'khach4.quochuy@furnihome.vn',
    phone: '0902000004',
    province: 'TP. Hồ Chí Minh',
    district: 'Quận Bình Thạnh',
    ward: 'Phường 22',
    streetAddress: '208 Nguyễn Hữu Cảnh',
  },
  {
    fullName: 'Hoàng Thanh Hà',
    email: 'khach5.thanhha@furnihome.vn',
    phone: '0902000005',
    province: 'Bình Dương',
    district: 'TP. Thủ Dầu Một',
    ward: 'Phường Phú Hòa',
    streetAddress: '19 Đại lộ Bình Dương',
  },
  {
    fullName: 'Đỗ Bảo Long',
    email: 'khach6.baolong@furnihome.vn',
    phone: '0902000006',
    province: 'Hải Phòng',
    district: 'Quận Ngô Quyền',
    ward: 'Phường Lạch Tray',
    streetAddress: '88 Lạch Tray',
  },
  {
    fullName: 'Bùi Phương Vy',
    email: 'khach7.phuongvy@furnihome.vn',
    phone: '0902000007',
    province: 'Cần Thơ',
    district: 'Quận Ninh Kiều',
    ward: 'Phường An Khánh',
    streetAddress: '72 Nguyễn Văn Cừ',
  },
];

const RATING_POOL = [5, 5, 4, 5, 4, 5, 4, 3, 5, 5];

function buildReviewComment(productName: string, categoryName: string, variantIdx: number): string {
  const templates = [
    `Chất lượng ${productName} rất chắc chắn, hoàn thiện bề mặt mịn và màu sắc đúng như ảnh trên web.`,
    `Đặt ${productName} cho không gian ${categoryName.toLowerCase()} ở nhà rất hợp, phong cách tối giản nhìn thoáng và sang.`,
    `Đóng gói kỹ, giao hàng đúng hẹn và hỗ trợ lắp đặt tận nơi chu đáo. Rất hài lòng với ${productName}.`,
    `Kích thước đúng thông số mô tả, dùng công cụ đo phòng trên web trước khi đặt nên vừa vặn luôn.`,
    `Chất liệu bền đẹp, các đường ghép nối tỉ mỉ, không có mùi khó chịu khi mới mở hộp.`,
    `Thiết kế thanh lịch, dễ phối với đồ gỗ và tông màu trung tính sẵn có trong nhà.`,
    `Giá hợp lý so với độ hoàn thiện thực tế. Nhân viên tư vấn nhiệt tình giúp mình chọn đúng phiên bản màu.`,
    `Sản phẩm ${productName} nhìn ngoài đời còn đẹp hơn ảnh, ngồi/sử dụng rất thoải mái.`,
    `Giao hàng nhanh trong nội thành, khung chắc chắn và phụ kiện đi kèm đầy đủ.`,
    `Mình đã mua nhiều món ở FurniHome và ${productName} vẫn giữ phong độ rất ổn, xứng đáng 5 sao.`,
    `Tông màu ấm áp chuẩn Scandinavian, tạo điểm nhấn nhẹ nhàng mà không bị rối mắt.`,
    `Sản phẩm ổn trong tầm giá, đóng gói cẩn thận, chỉ hơi chờ giao một chút do cuối tuần đông đơn.`,
    `Rất thích độ hoàn thiện của ${productName}, các góc cạnh bo tròn an toàn cho nhà có trẻ nhỏ.`,
    `Dễ vệ sinh lau chùi hàng ngày, đặt vào góc phòng nhìn gọn gàng và có gu hơn hẳn.`,
  ];
  return templates[variantIdx % templates.length];
}

export async function seedAccountsAndReviews(prisma: PrismaClient) {
  const roleCustomer = await prisma.role.upsert({
    where: { name: 'CUSTOMER' },
    update: {},
    create: { name: 'CUSTOMER', description: 'Khách hàng mua sắm trực tuyến' },
  });

  const roleAdmin = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: { name: 'ADMIN', description: 'Quản trị viên toàn hệ thống' },
  });

  const passwordHash = await bcrypt.hash('Password123!', 10);

  const createdAdmins = [];
  for (const admin of ADMIN_ACCOUNTS) {
    const user = await prisma.user.upsert({
      where: { email: admin.email },
      update: {},
      create: {
        roleId: roleAdmin.id,
        fullName: admin.fullName,
        email: admin.email,
        passwordHash,
        phone: admin.phone,
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });
    createdAdmins.push(user);
  }

  const createdCustomers = [];
  for (const customer of CUSTOMER_ACCOUNTS) {
    const user = await prisma.user.upsert({
      where: { email: customer.email },
      update: {},
      create: {
        roleId: roleCustomer.id,
        fullName: customer.fullName,
        email: customer.email,
        passwordHash,
        phone: customer.phone,
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });

    const existingAddr = await prisma.address.findFirst({ where: { userId: user.id } });
    if (!existingAddr) {
      await prisma.address.create({
        data: {
          userId: user.id,
          recipientName: customer.fullName,
          phone: customer.phone,
          province: customer.province,
          district: customer.district,
          ward: customer.ward,
          streetAddress: customer.streetAddress,
          isDefault: true,
        },
      });
    }

    createdCustomers.push(user);
  }

  const products = await prisma.product.findMany({
    where: { status: { not: 'INACTIVE' } },
    include: {
      category: { select: { name: true } },
      reviews: { select: { userId: true } },
    },
    orderBy: { id: 'asc' },
  });

  const now = Date.now();
  const reviewsToInsert: Array<{
    userId: bigint;
    productId: bigint;
    rating: number;
    comment: string;
    status: string;
    createdAt: Date;
  }> = [];

  for (const product of products) {
    const targetCount = 3 + (Number(product.id) % 3); // 3, 4, or 5 reviews per product
    const existingReviewerIds = new Set(product.reviews.map((r) => r.userId.toString()));
    const needed = Math.max(0, targetCount - product.reviews.length);

    if (needed === 0) continue;

    let added = 0;
    const startOffset = Number(product.id) * 3;
    for (let step = 0; step < createdCustomers.length && added < needed; step++) {
      const reviewer = createdCustomers[(startOffset + step) % createdCustomers.length];
      if (existingReviewerIds.has(reviewer.id.toString())) continue;

      existingReviewerIds.add(reviewer.id.toString());
      const seedIdx = Number(product.id) + added * 5 + step;
      const rating = RATING_POOL[seedIdx % RATING_POOL.length];
      const comment = buildReviewComment(
        product.name,
        product.category?.name ?? 'nội thất',
        seedIdx
      );
      const daysAgo = 2 + ((Number(product.id) * 3 + added * 7) % 55);

      reviewsToInsert.push({
        userId: reviewer.id,
        productId: product.id,
        rating,
        comment,
        status: 'VISIBLE',
        createdAt: new Date(now - daysAgo * 24 * 60 * 60 * 1000),
      });
      added++;
    }
  }

  if (reviewsToInsert.length > 0) {
    await prisma.review.createMany({ data: reviewsToInsert });
  }

  console.log(
    `Seeded ${createdAdmins.length} admin accounts, ${createdCustomers.length} customer accounts, and ${reviewsToInsert.length} new product reviews across ${products.length} products.`
  );
}

if (require.main === module) {
  const prisma = new PrismaClient();
  seedAccountsAndReviews(prisma)
    .catch((err) => {
      console.error('Seed accounts & reviews error:', err);
      process.exit(1);
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}
