import { prisma } from '../../config/database';
import { PAYMENT_STATUS } from '../../constants/enums';
import { ApiError } from '../../utils/ApiError';

export const paymentService = {
  async confirmMockPayment(orderId: string, userId: string, simulateSuccess = true) {
    const oid = BigInt(orderId);
    const order = await prisma.order.findFirst({
      where: { id: oid, userId: BigInt(userId) },
    });

    if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');

    const nextStatus = simulateSuccess ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.FAILED;
    const transactionCode = `MOCK-PAY-${Date.now()}`;

    return prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id: oid },
        data: { paymentStatus: nextStatus },
      });

      const payment = await tx.payment.create({
        data: {
          orderId: oid,
          paymentMethod: order.paymentMethod,
          transactionCode,
          amount: order.totalAmount,
          status: nextStatus,
          paidAt: simulateSuccess ? new Date() : null,
        },
      });

      return { order: updatedOrder, payment };
    });
  },
};
