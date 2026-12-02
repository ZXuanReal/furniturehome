import { Prisma } from '@prisma/client';
import { prisma } from '../../config/database';
import {
  INVENTORY_TX_TYPE,
  ORDER_STATUS,
  ORDER_STATUS_TRANSITIONS,
  OrderStatusType,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
} from '../../constants/enums';
import { ApiError } from '../../utils/ApiError';
import { recordActivityLog } from '../../utils/activityLogger';
import { generateOrderCode } from '../../utils/generateOrderCode';
import { computeCouponDiscount } from '../coupons/coupon.service';

export function isValidOrderTransition(
  from: OrderStatusType,
  to: OrderStatusType
): boolean {
  return ORDER_STATUS_TRANSITIONS[from]?.includes(to) ?? false;
}

export const orderService = {
  async createOrder(
    userId: string,
    input: {
      addressId?: string | null;
      shippingRecipient: string;
      shippingPhone: string;
      shippingAddress: string;
      paymentMethod: 'COD' | 'MOCK_ONLINE';
      couponCode?: string | null;
      shippingFee?: number;
      note?: string | null;
    }
  ) {
    const uid = BigInt(userId);

    return prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: { userId: uid },
        include: {
          items: {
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
          },
        },
      });

      if (!cart || cart.items.length === 0) {
        throw ApiError.badRequest('Giỏ hàng đang trống');
      }

      let subtotal = 0;
      for (const item of cart.items) {
        if (!item.variant.isActive || item.variant.product.status === 'INACTIVE') {
          throw ApiError.badRequest(`Sản phẩm ${item.variant.product.name} đã ngừng kinh doanh`);
        }
        if (item.quantity > item.variant.stockQuantity) {
          throw ApiError.badRequest(
            `Sản phẩm ${item.variant.product.name} (${item.variant.sku}) chỉ còn ${item.variant.stockQuantity} sản phẩm`
          );
        }
        subtotal += Number(item.variant.price) * item.quantity;
      }

      let couponId: bigint | null = null;
      let discountAmount = 0;

      if (input.couponCode) {
        const coupon = await tx.coupon.findUnique({
          where: { code: input.couponCode.trim().toUpperCase() },
        });
        const now = new Date();
        if (
          !coupon ||
          !coupon.isActive ||
          now < coupon.startAt ||
          now > coupon.endAt ||
          (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) ||
          subtotal < Number(coupon.minOrderAmount)
        ) {
          throw ApiError.badRequest('Mã giảm giá không hợp lệ hoặc không đủ điều kiện');
        }
        couponId = coupon.id;
        discountAmount = computeCouponDiscount(coupon, subtotal);
        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }

      const calculatedShippingFee =
        input.shippingFee !== undefined
          ? input.shippingFee
          : subtotal >= 5000000
          ? 0
          : 150000;

      const totalAmount = Math.max(0, subtotal - discountAmount + calculatedShippingFee);
      const orderCode = generateOrderCode();
      const paymentStatus =
        input.paymentMethod === PAYMENT_METHOD.MOCK_ONLINE
          ? PAYMENT_STATUS.PENDING
          : PAYMENT_STATUS.UNPAID;

      const order = await tx.order.create({
        data: {
          orderCode,
          userId: uid,
          addressId: input.addressId ? BigInt(input.addressId) : null,
          couponId,
          subtotal,
          discountAmount,
          shippingFee: calculatedShippingFee,
          totalAmount,
          paymentMethod: input.paymentMethod,
          paymentStatus,
          orderStatus: ORDER_STATUS.PENDING,
          shippingRecipient: input.shippingRecipient,
          shippingPhone: input.shippingPhone,
          shippingAddress: input.shippingAddress,
          note: input.note ?? null,
          items: {
            create: cart.items.map((item) => {
              const unitPrice = Number(item.variant.price);
              const parts = [
                item.variant.color,
                item.variant.material,
                item.variant.widthCm && item.variant.depthCm && item.variant.heightCm
                  ? `${item.variant.widthCm}×${item.variant.depthCm}×${item.variant.heightCm} cm`
                  : null,
              ].filter(Boolean);
              return {
                variantId: item.variantId,
                productName: item.variant.product.name,
                sku: item.variant.sku,
                variantDescription: parts.join(' · '),
                imageUrl: item.variant.product.images[0]?.imageUrl ?? null,
                unitPrice,
                quantity: item.quantity,
                subtotal: unitPrice * item.quantity,
              };
            }),
          },
          payments: {
            create: [
              {
                paymentMethod: input.paymentMethod,
                transactionCode: `${input.paymentMethod}-${Date.now()}`,
                amount: totalAmount,
                status: paymentStatus,
              },
            ],
          },
          statusHistory: {
            create: [
              {
                changedBy: uid,
                oldStatus: null,
                newStatus: ORDER_STATUS.PENDING,
                note: 'Khách hàng tạo đơn hàng mới',
              },
            ],
          },
        },
        include: { items: true, payments: true, statusHistory: true },
      });

      if (couponId) {
        await tx.couponUsage.create({
          data: {
            couponId,
            userId: uid,
            orderId: order.id,
            discountAmount,
          },
        });
      }

      // Atomic stock decrement + inventory transaction ledger
      for (const item of cart.items) {
        const stockBefore = item.variant.stockQuantity;
        const stockAfter = stockBefore - item.quantity;

        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQuantity: stockAfter },
        });

        await tx.inventoryTransaction.create({
          data: {
            variantId: item.variantId,
            userId: uid,
            transactionType: INVENTORY_TX_TYPE.EXPORT,
            quantity: -item.quantity,
            stockBefore,
            stockAfter,
            referenceType: 'ORDER',
            referenceId: order.id,
            reason: `Xuất kho cho đơn hàng ${orderCode}`,
          },
        });
      }

      await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
      return order;
    });
  },

  async listMyOrders(userId: string, status?: string) {
    const where: Prisma.OrderWhereInput = { userId: BigInt(userId) };
    if (status && status !== 'ALL') {
      where.orderStatus = status;
    }

    return prisma.order.findMany({
      where,
      include: {
        items: true,
        payments: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  },

  async getOrderDetail(orderId: string, userId?: string) {
    const where: Prisma.OrderWhereInput = /^\d+$/.test(orderId)
      ? { id: BigInt(orderId) }
      : { orderCode: orderId };
    if (userId) {
      where.userId = BigInt(userId);
    }

    const order = await prisma.order.findFirst({
      where,
      include: {
        customer: {
          select: { id: true, fullName: true, email: true, phone: true },
        },
        processor: {
          select: { id: true, fullName: true },
        },
        items: {
          include: {
            review: { select: { id: true, rating: true } },
          },
        },
        payments: { orderBy: { createdAt: 'desc' } },
        statusHistory: {
          include: { user: { select: { fullName: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');

    return {
      ...order,
      statusHistory: order.statusHistory.map((h) => ({
        ...h,
        changedByName: h.user.fullName,
      })),
    };
  },

  async cancelByCustomer(orderId: string, userId: string, reason?: string) {
    const oid = BigInt(orderId);
    const uid = BigInt(userId);
    const order = await prisma.order.findFirst({
      where: { id: oid, userId: uid },
      include: { items: true },
    });

    if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');
    if (
      order.orderStatus !== ORDER_STATUS.PENDING &&
      order.orderStatus !== ORDER_STATUS.CONFIRMED
    ) {
      throw ApiError.badRequest(
        'Chỉ có thể hủy đơn hàng khi đang ở trạng thái Chờ xác nhận hoặc Đã xác nhận'
      );
    }

    return this.transitionOrderStatus(
      oid,
      uid,
      ORDER_STATUS.CANCELLED,
      reason || 'Khách hàng yêu cầu hủy đơn'
    );
  },

  async transitionOrderStatus(
    orderId: bigint,
    actorId: bigint,
    newStatus: OrderStatusType,
    note?: string
  ) {
    return prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true },
      });
      if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');

      const currentStatus = order.orderStatus as OrderStatusType;
      if (!isValidOrderTransition(currentStatus, newStatus)) {
        throw ApiError.badRequest(
          `Không thể chuyển trạng thái đơn từ ${currentStatus} sang ${newStatus}`
        );
      }

      // Restore stock once when transitioning into CANCELLED
      if (
        newStatus === ORDER_STATUS.CANCELLED &&
        currentStatus !== ORDER_STATUS.CANCELLED
      ) {
        for (const item of order.items) {
          if (!item.variantId) continue;
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
          });
          if (!variant) continue;
          const stockBefore = variant.stockQuantity;
          const stockAfter = stockBefore + item.quantity;

          await tx.productVariant.update({
            where: { id: variant.id },
            data: { stockQuantity: stockAfter },
          });

          await tx.inventoryTransaction.create({
            data: {
              variantId: variant.id,
              userId: actorId,
              transactionType: INVENTORY_TX_TYPE.RETURN,
              quantity: item.quantity,
              stockBefore,
              stockAfter,
              referenceType: 'ORDER_CANCEL',
              referenceId: order.id,
              reason: `Hoàn tồn kho do hủy đơn ${order.orderCode}`,
            },
          });
        }
      }

      const nextPaymentStatus =
        newStatus === ORDER_STATUS.COMPLETED && order.paymentMethod === PAYMENT_METHOD.COD
          ? PAYMENT_STATUS.PAID
          : order.paymentStatus;

      const updated = await tx.order.update({
        where: { id: order.id },
        data: {
          orderStatus: newStatus,
          paymentStatus: nextPaymentStatus,
          processedBy: actorId,
        },
        include: {
          items: true,
          statusHistory: { orderBy: { createdAt: 'asc' } },
        },
      });

      if (
        newStatus === ORDER_STATUS.COMPLETED &&
        order.paymentMethod === PAYMENT_METHOD.COD
      ) {
        await tx.payment.updateMany({
          where: { orderId: order.id },
          data: { status: PAYMENT_STATUS.PAID, paidAt: new Date() },
        });
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          changedBy: actorId,
          oldStatus: currentStatus,
          newStatus,
          note: note ?? null,
        },
      });

      await recordActivityLog(
        {
          userId: actorId,
          action: 'UPDATE_ORDER_STATUS',
          entityType: 'ORDER',
          entityId: order.id,
          oldData: { orderStatus: currentStatus },
          newData: { orderStatus: newStatus, note },
        },
        tx
      );

      return updated;
    });
  },

  async listAllOrders(query: {
    status?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 15;
    const where: Prisma.OrderWhereInput = {};

    if (query.status && query.status !== 'ALL') {
      where.orderStatus = query.status;
    }

    if (query.search) {
      where.OR = [
        { orderCode: { contains: query.search, mode: 'insensitive' } },
        { shippingRecipient: { contains: query.search, mode: 'insensitive' } },
        { shippingPhone: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        include: {
          customer: { select: { id: true, fullName: true, email: true } },
          items: true,
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      items,
      meta: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    };
  },

  async addInternalNote(orderId: string, internalNote: string, actorId: string) {
    const oid = BigInt(orderId);
    const updated = await prisma.order.update({
      where: { id: oid },
      data: { internalNote },
    });
    await recordActivityLog({
      userId: BigInt(actorId),
      action: 'ADD_ORDER_INTERNAL_NOTE',
      entityType: 'ORDER',
      entityId: oid,
      newData: { internalNote },
    });
    return updated;
  },
};
