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

/**
 * Sort cart/order items by variantId ascending before acquiring row-level locks
 * to guarantee consistent lock ordering and prevent PostgreSQL deadlocks.
 */
export function sortItemsByVariantId<T extends { variantId: bigint | null }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const aid = a.variantId ?? BigInt(0);
    const bid = b.variantId ?? BigInt(0);
    return aid < bid ? -1 : aid > bid ? 1 : 0;
  });
}

export const orderService = {
  async createOrder(
    userId: string,
    input: {
      addressId?: string | null;
      shippingRecipient: string;
      shippingPhone: string;
      shippingAddress: string;
      paymentMethod: 'COD' | 'VNPAY' | 'MOMO_QR' | 'MOCK_ONLINE';
      couponCode?: string | null;
      shippingFee?: number;
      note?: string | null;
      cartItemIds?: string[];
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

      const requestedIds = input.cartItemIds?.filter(Boolean) ?? [];
      const selectedCartItems =
        requestedIds.length > 0
          ? cart.items.filter((item) => requestedIds.includes(item.id.toString()))
          : cart.items;

      if (selectedCartItems.length === 0) {
        throw ApiError.badRequest('Vui lòng chọn ít nhất 1 sản phẩm hợp lệ trong giỏ hàng');
      }

      let subtotal = 0;
      for (const item of selectedCartItems) {
        if (!item.variant.isActive || item.variant.product.status === 'INACTIVE') {
          throw ApiError.badRequest(`Sản phẩm ${item.variant.product.name} đã ngừng kinh doanh`);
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
          subtotal < Number(coupon.minOrderAmount)
        ) {
          throw ApiError.badRequest('Mã giảm giá không hợp lệ hoặc không đủ điều kiện');
        }
        // Atomic conditional increment to prevent exceeding usageLimit under concurrency
        const couponRows = await tx.$queryRaw<Array<{ used_count: number }>>`
          UPDATE coupons
          SET used_count = used_count + 1
          WHERE id = ${coupon.id}
            AND is_active = true
            AND (usage_limit IS NULL OR used_count < usage_limit)
          RETURNING used_count
        `;
        if (couponRows.length === 0) {
          throw ApiError.conflict('Mã giảm giá đã hết lượt sử dụng');
        }
        couponId = coupon.id;
        discountAmount = computeCouponDiscount(coupon, subtotal);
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
        input.paymentMethod === PAYMENT_METHOD.COD
          ? PAYMENT_STATUS.UNPAID
          : PAYMENT_STATUS.PENDING;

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
            create: selectedCartItems.map((item) => {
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
                provider: input.paymentMethod,
                transactionCode: `${input.paymentMethod}-${Date.now()}`,
                transferNote:
                  input.paymentMethod === PAYMENT_METHOD.MOMO_QR
                    ? `FURNIHOME ${orderCode}`
                    : null,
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

      // Atomic conditional stock decrement with consistent lock ordering (prevents overselling & deadlocks)
      const sortedItems = sortItemsByVariantId(selectedCartItems);
      for (const item of sortedItems) {
        const updatedRows = await tx.$queryRaw<Array<{ stock_quantity: number }>>`
          UPDATE product_variants
          SET stock_quantity = stock_quantity - ${item.quantity}
          WHERE id = ${item.variantId}
            AND is_active = true
            AND stock_quantity >= ${item.quantity}
          RETURNING stock_quantity
        `;

        if (updatedRows.length === 0) {
          throw ApiError.conflict(
            `Sản phẩm ${item.variant.product.name} (${item.variant.sku}) không đủ tồn kho`
          );
        }

        const stockAfter = updatedRows[0].stock_quantity;
        const stockBefore = stockAfter + item.quantity;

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

      await tx.cartItem.deleteMany({
        where: {
          cartId: cart.id,
          id: { in: selectedCartItems.map((i) => i.id) },
        },
      });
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
            variant: { select: { productId: true } },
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
      items: order.items.map((item) => ({
        ...item,
        productId: item.variant?.productId?.toString() ?? null,
      })),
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

      const nextPaymentStatus =
        newStatus === ORDER_STATUS.COMPLETED && order.paymentMethod === PAYMENT_METHOD.COD
          ? PAYMENT_STATUS.PAID
          : order.paymentStatus;

      // Guard status transition atomically so concurrent cancels cannot double-restore stock
      const transitionResult = await tx.order.updateMany({
        where: { id: order.id, orderStatus: currentStatus },
        data: {
          orderStatus: newStatus,
          paymentStatus: nextPaymentStatus,
          processedBy: actorId,
        },
      });
      if (transitionResult.count === 0) {
        throw ApiError.conflict('Đơn hàng đã được cập nhật bởi yêu cầu khác, vui lòng tải lại');
      }

      // Restore stock atomically once when transitioning into CANCELLED
      if (
        newStatus === ORDER_STATUS.CANCELLED &&
        currentStatus !== ORDER_STATUS.CANCELLED
      ) {
        const sortedItems = sortItemsByVariantId(order.items);
        for (const item of sortedItems) {
          if (!item.variantId) continue;
          const restoredRows = await tx.$queryRaw<Array<{ stock_quantity: number }>>`
            UPDATE product_variants
            SET stock_quantity = stock_quantity + ${item.quantity}
            WHERE id = ${item.variantId}
            RETURNING stock_quantity
          `;
          if (restoredRows.length === 0) continue;
          const stockAfter = restoredRows[0].stock_quantity;
          const stockBefore = stockAfter - item.quantity;

          await tx.inventoryTransaction.create({
            data: {
              variantId: item.variantId,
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

      const updated = await tx.order.findUniqueOrThrow({
        where: { id: order.id },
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
