import { prisma } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { recordActivityLog } from '../../utils/activityLogger';

export function computeCouponDiscount(
  coupon: {
    discountType: string;
    discountValue: unknown;
    maxDiscount: unknown;
  },
  subtotal: number
): number {
  const val = Number(coupon.discountValue);
  let discount = 0;
  if (coupon.discountType === 'PERCENTAGE') {
    discount = Math.round((subtotal * val) / 100);
    if (coupon.maxDiscount !== null && coupon.maxDiscount !== undefined) {
      discount = Math.min(discount, Number(coupon.maxDiscount));
    }
  } else {
    discount = val;
  }
  return Math.min(discount, subtotal);
}

export const couponService = {
  async validateForSubtotal(code: string, subtotal: number) {
    const coupon = await prisma.coupon.findUnique({
      where: { code: code.trim().toUpperCase() },
    });

    if (!coupon || !coupon.isActive) {
      throw ApiError.badRequest('Mã giảm giá không tồn tại hoặc đã ngừng áp dụng');
    }

    const now = new Date();
    if (now < coupon.startAt || now > coupon.endAt) {
      throw ApiError.badRequest('Mã giảm giá chưa bắt đầu hoặc đã hết hạn');
    }

    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      throw ApiError.badRequest('Mã giảm giá đã hết lượt sử dụng');
    }

    if (subtotal < Number(coupon.minOrderAmount)) {
      throw ApiError.badRequest(
        `Đơn hàng tối thiểu ${Number(coupon.minOrderAmount).toLocaleString('vi-VN')} ₫ để áp dụng mã này`
      );
    }

    const discountAmount = computeCouponDiscount(coupon, subtotal);
    return { coupon, discountAmount };
  },

  async listAdmin() {
    return prisma.coupon.findMany({ orderBy: { id: 'desc' } });
  },

  async create(
    data: {
      code: string;
      discountType: string;
      discountValue: number;
      minOrderAmount: number;
      maxDiscount?: number | null;
      usageLimit?: number | null;
      startAt: string;
      endAt: string;
      isActive: boolean;
    },
    actorId: string
  ) {
    const created = await prisma.coupon.create({
      data: {
        code: data.code.toUpperCase(),
        discountType: data.discountType,
        discountValue: data.discountValue,
        minOrderAmount: data.minOrderAmount,
        maxDiscount: data.maxDiscount ?? null,
        usageLimit: data.usageLimit ?? null,
        startAt: new Date(data.startAt),
        endAt: new Date(data.endAt),
        isActive: data.isActive,
      },
    });
    await recordActivityLog({
      userId: BigInt(actorId),
      action: 'CREATE_COUPON',
      entityType: 'COUPON',
      entityId: created.id,
      newData: created,
    });
    return created;
  },

  async update(
    id: string,
    data: Partial<{
      code: string;
      discountType: string;
      discountValue: number;
      minOrderAmount: number;
      maxDiscount: number | null;
      usageLimit: number | null;
      startAt: string;
      endAt: string;
      isActive: boolean;
    }>,
    actorId: string
  ) {
    const cid = BigInt(id);
    const updated = await prisma.coupon.update({
      where: { id: cid },
      data: {
        ...(data.code !== undefined ? { code: data.code.toUpperCase() } : {}),
        ...(data.discountType !== undefined ? { discountType: data.discountType } : {}),
        ...(data.discountValue !== undefined ? { discountValue: data.discountValue } : {}),
        ...(data.minOrderAmount !== undefined ? { minOrderAmount: data.minOrderAmount } : {}),
        ...(data.maxDiscount !== undefined ? { maxDiscount: data.maxDiscount } : {}),
        ...(data.usageLimit !== undefined ? { usageLimit: data.usageLimit } : {}),
        ...(data.startAt !== undefined ? { startAt: new Date(data.startAt) } : {}),
        ...(data.endAt !== undefined ? { endAt: new Date(data.endAt) } : {}),
        ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
      },
    });
    await recordActivityLog({
      userId: BigInt(actorId),
      action: 'UPDATE_COUPON',
      entityType: 'COUPON',
      entityId: cid,
      newData: updated,
    });
    return updated;
  },

  async delete(id: string) {
    return prisma.coupon.delete({ where: { id: BigInt(id) } });
  },

  async listPublicActive() {
    const now = new Date();
    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        startAt: { lte: now },
        endAt: { gte: now },
      },
      select: {
        code: true,
        discountType: true,
        discountValue: true,
        minOrderAmount: true,
        maxDiscount: true,
        usageLimit: true,
        usedCount: true,
        endAt: true,
      },
      orderBy: { endAt: 'asc' },
    });

    return coupons
      .filter((c) => c.usageLimit === null || c.usedCount < c.usageLimit)
      .map((c) => ({
        code: c.code,
        discountType: c.discountType,
        discountValue: Number(c.discountValue),
        minOrderAmount: Number(c.minOrderAmount),
        maxDiscount: c.maxDiscount !== null ? Number(c.maxDiscount) : null,
        endAt: c.endAt.toISOString(),
      }));
  },
};
