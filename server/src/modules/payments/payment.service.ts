import crypto from 'crypto';
import { prisma } from '../../config/database';
import { env } from '../../config/env';
import { PAYMENT_METHOD, PAYMENT_STATUS } from '../../constants/enums';
import { ApiError } from '../../utils/ApiError';
import { recordActivityLog } from '../../utils/activityLogger';

export function removeVietnameseDiacritics(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D');
}

export function formatVNPayDate(date: Date): string {
  // Always format in Asia/Ho_Chi_Minh (UTC+7)
  const vnTime = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return vnTime.toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
}

/**
 * Matches PHP urlencode() behavior required by VNPay v2.1.0 checksum spec.
 */
export function phpUrlEncode(value: string): string {
  return encodeURIComponent(value).replace(/%20/g, '+');
}

export function buildVNPayHashData(params: Record<string, string | number | undefined>): string {
  const keys = Object.keys(params)
    .filter(
      (k) =>
        k.startsWith('vnp_') &&
        k !== 'vnp_SecureHash' &&
        k !== 'vnp_SecureHashType' &&
        params[k] !== undefined &&
        params[k] !== ''
    )
    .sort();

  return keys.map((k) => `${phpUrlEncode(k)}=${phpUrlEncode(String(params[k]))}`).join('&');
}

export function signVNPayParams(
  params: Record<string, string | number | undefined>,
  secret: string
): string {
  const hashData = buildVNPayHashData(params);
  return crypto.createHmac('sha512', secret).update(hashData, 'utf-8').digest('hex');
}

export function verifyVNPaySignature(
  params: Record<string, string | number | undefined>,
  secret: string
): boolean {
  const receivedHash = String(params.vnp_SecureHash ?? '').toLowerCase();
  if (!receivedHash || !secret) return false;
  const expectedHash = signVNPayParams(params, secret).toLowerCase();
  if (receivedHash.length !== expectedHash.length) return false;
  try {
    return crypto.timingSafeEqual(
      Buffer.from(receivedHash, 'hex'),
      Buffer.from(expectedHash, 'hex')
    );
  } catch {
    return false;
  }
}

export const paymentService = {
  async createVNPayUrl(orderId: string, userId: string, ipAddr = '127.0.0.1') {
    if (!env.VNP_TMN_CODE || !env.VNP_HASH_SECRET) {
      throw ApiError.internal('VNPay chưa được cấu hình VNP_TMN_CODE hoặc VNP_HASH_SECRET');
    }

    const oid = BigInt(orderId);
    const uid = BigInt(userId);
    const order = await prisma.order.findFirst({
      where: { id: oid, userId: uid },
    });

    if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');
    if (order.paymentStatus === PAYMENT_STATUS.PAID) {
      throw ApiError.badRequest('Đơn hàng này đã được thanh toán');
    }
    if (order.orderStatus === 'CANCELLED') {
      throw ApiError.badRequest('Không thể thanh toán đơn hàng đã hủy');
    }

    const amount = Number(order.totalAmount);
    const vnpTxnRef = `${order.orderCode}-${Date.now()}`;
    const now = new Date();
    const createDate = formatVNPayDate(now);
    const expireDate = formatVNPayDate(new Date(now.getTime() + 15 * 60 * 1000));
    const clientIp = ipAddr === '::1' ? '127.0.0.1' : ipAddr.replace('::ffff:', '');

    const vnpParams: Record<string, string | number> = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: env.VNP_TMN_CODE,
      vnp_Amount: Math.round(amount * 100),
      vnp_CurrCode: 'VND',
      vnp_TxnRef: vnpTxnRef,
      vnp_OrderInfo: removeVietnameseDiacritics(`Thanh toan don hang ${order.orderCode}`),
      vnp_OrderType: 'other',
      vnp_Locale: 'vn',
      vnp_ReturnUrl: env.VNP_RETURN_URL,
      vnp_IpAddr: clientIp,
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate,
    };

    const queryData = buildVNPayHashData(vnpParams);
    const secureHash = signVNPayParams(vnpParams, env.VNP_HASH_SECRET);
    const paymentUrl = `${env.VNP_URL}?${queryData}&vnp_SecureHash=${secureHash}`;

    const payment = await prisma.$transaction(async (tx) => {
      await tx.order.update({
        where: { id: oid },
        data: {
          paymentMethod: PAYMENT_METHOD.VNPAY,
          paymentStatus: PAYMENT_STATUS.PENDING,
        },
      });

      return tx.payment.create({
        data: {
          orderId: oid,
          paymentMethod: PAYMENT_METHOD.VNPAY,
          provider: PAYMENT_METHOD.VNPAY,
          transactionCode: vnpTxnRef,
          vnpTxnRef,
          amount: order.totalAmount,
          status: PAYMENT_STATUS.PENDING,
        },
      });
    });

    return {
      paymentUrl,
      vnpTxnRef,
      paymentId: payment.id.toString(),
      orderId: order.id.toString(),
      orderCode: order.orderCode,
    };
  },

  async handleVNPayReturn(rawQuery: Record<string, string>) {
    const isValid = verifyVNPaySignature(rawQuery, env.VNP_HASH_SECRET);
    if (!isValid) {
      return {
        isValid: false,
        isSuccess: false,
        message: 'Chữ ký VNPay không hợp lệ',
        responseCode: rawQuery.vnp_ResponseCode ?? '97',
      };
    }

    const vnpTxnRef = rawQuery.vnp_TxnRef ?? '';
    const vnpResponseCode = rawQuery.vnp_ResponseCode ?? '';
    const vnpTransactionStatus = rawQuery.vnp_TransactionStatus ?? '';
    const vnpTransactionNo = rawQuery.vnp_TransactionNo ?? '';
    const vnpBankCode = rawQuery.vnp_BankCode ?? '';
    const vnpAmount = rawQuery.vnp_Amount ? Number(rawQuery.vnp_Amount) / 100 : 0;

    const payment = await prisma.payment.findUnique({
      where: { vnpTxnRef },
      include: { order: true },
    });

    if (!payment) {
      return {
        isValid: true,
        isSuccess: false,
        message: 'Không tìm thấy giao dịch',
        vnpTxnRef,
        responseCode: vnpResponseCode,
      };
    }

    if (Math.abs(Number(payment.amount) - vnpAmount) > 0.01) {
      return {
        isValid: true,
        isSuccess: false,
        message: 'Số tiền thanh toán không khớp với đơn hàng',
        orderId: payment.orderId.toString(),
        orderCode: payment.order.orderCode,
        vnpTxnRef,
        responseCode: '04',
      };
    }

    const isSuccess = vnpResponseCode === '00' && vnpTransactionStatus === '00';
    const nextStatus = isSuccess ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.FAILED;

    // Idempotent atomic update: only transition if not already PAID
    await prisma.$transaction(async (tx) => {
      const updated = await tx.payment.updateMany({
        where: { id: payment.id, status: PAYMENT_STATUS.PENDING },
        data: {
          status: nextStatus,
          vnpTransactionNo,
          vnpResponseCode,
          vnpBankCode,
          rawPayload: rawQuery,
          paidAt: isSuccess ? new Date() : null,
        },
      });

      if (updated.count === 1) {
        await tx.order.update({
          where: { id: payment.orderId },
          data: { paymentStatus: nextStatus },
        });
      }
    });

    return {
      isValid: true,
      isSuccess,
      status: payment.status === PAYMENT_STATUS.PAID ? PAYMENT_STATUS.PAID : nextStatus,
      orderId: payment.orderId.toString(),
      orderCode: payment.order.orderCode,
      amount: Number(payment.amount),
      vnpTxnRef,
      vnpTransactionNo,
      vnpBankCode,
      responseCode: vnpResponseCode,
      message: isSuccess
        ? 'Thanh toán VNPay thành công'
        : 'Giao dịch VNPay không thành công hoặc đã bị hủy',
    };
  },

  async handleVNPayIPN(rawQuery: Record<string, string>) {
    try {
      if (!verifyVNPaySignature(rawQuery, env.VNP_HASH_SECRET)) {
        return { RspCode: '97', Message: 'Invalid Signature' };
      }

      const vnpTxnRef = rawQuery.vnp_TxnRef ?? '';
      const vnpResponseCode = rawQuery.vnp_ResponseCode ?? '';
      const vnpTransactionStatus = rawQuery.vnp_TransactionStatus ?? '';
      const vnpTransactionNo = rawQuery.vnp_TransactionNo ?? '';
      const vnpBankCode = rawQuery.vnp_BankCode ?? '';
      const vnpAmount = rawQuery.vnp_Amount ? Number(rawQuery.vnp_Amount) / 100 : 0;

      const payment = await prisma.payment.findUnique({ where: { vnpTxnRef } });
      if (!payment) {
        return { RspCode: '01', Message: 'Order not found' };
      }

      if (Math.abs(Number(payment.amount) - vnpAmount) > 0.01) {
        return { RspCode: '04', Message: 'Invalid amount' };
      }

      if (payment.status === PAYMENT_STATUS.PAID) {
        return { RspCode: '02', Message: 'Order already confirmed' };
      }

      const isSuccess = vnpResponseCode === '00' && vnpTransactionStatus === '00';
      const nextStatus = isSuccess ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.FAILED;

      await prisma.$transaction(async (tx) => {
        const updated = await tx.payment.updateMany({
          where: { id: payment.id, status: PAYMENT_STATUS.PENDING },
          data: {
            status: nextStatus,
            vnpTransactionNo,
            vnpResponseCode,
            vnpBankCode,
            rawPayload: rawQuery,
            paidAt: isSuccess ? new Date() : null,
          },
        });

        if (updated.count === 1) {
          await tx.order.update({
            where: { id: payment.orderId },
            data: { paymentStatus: nextStatus },
          });
        }
      });

      return { RspCode: '00', Message: 'Confirm Success' };
    } catch {
      return { RspCode: '99', Message: 'Unknown error' };
    }
  },

  async confirmMoMoSent(orderId: string, userId: string, transferNote?: string) {
    const oid = BigInt(orderId);
    const uid = BigInt(userId);
    const order = await prisma.order.findFirst({ where: { id: oid, userId: uid } });
    if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');
    if (order.paymentStatus === PAYMENT_STATUS.PAID) {
      throw ApiError.badRequest('Đơn hàng đã được xác nhận thanh toán');
    }

    const note = transferNote?.trim() || `FURNIHOME ${order.orderCode}`;

    return prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id: oid },
        data: {
          paymentMethod: PAYMENT_METHOD.MOMO_QR,
          paymentStatus: PAYMENT_STATUS.AWAITING_VERIFICATION,
        },
      });

      const payment = await tx.payment.create({
        data: {
          orderId: oid,
          paymentMethod: PAYMENT_METHOD.MOMO_QR,
          provider: PAYMENT_METHOD.MOMO_QR,
          transactionCode: `MOMO-QR-${order.orderCode}-${Date.now()}`,
          transferNote: note,
          amount: order.totalAmount,
          status: PAYMENT_STATUS.AWAITING_VERIFICATION,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: oid,
          changedBy: uid,
          oldStatus: order.orderStatus,
          newStatus: order.orderStatus,
          note: `Khách báo đã chuyển khoản MoMo QR (nội dung: ${note})`,
        },
      });

      return { order: updatedOrder, payment };
    });
  },

  async verifyMoMoPaymentByStaff(
    orderId: string,
    staffId: string,
    approved: boolean,
    note?: string
  ) {
    const oid = BigInt(orderId);
    const sid = BigInt(staffId);

    return prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({ where: { id: oid } });
      if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');
      if (order.paymentStatus === PAYMENT_STATUS.PAID) {
        throw ApiError.conflict('Đơn hàng đã được xác nhận thanh toán trước đó');
      }

      const nextStatus = approved ? PAYMENT_STATUS.PAID : PAYMENT_STATUS.FAILED;

      const updatedOrder = await tx.order.update({
        where: { id: oid },
        data: {
          paymentStatus: nextStatus,
          processedBy: sid,
        },
      });

      const latestPayment = await tx.payment.findFirst({
        where: { orderId: oid },
        orderBy: { createdAt: 'desc' },
      });

      if (latestPayment) {
        await tx.payment.update({
          where: { id: latestPayment.id },
          data: {
            status: nextStatus,
            confirmedBy: sid,
            paidAt: approved ? new Date() : null,
          },
        });
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: oid,
          changedBy: sid,
          oldStatus: order.orderStatus,
          newStatus: order.orderStatus,
          note:
            note ||
            (approved
              ? 'Nhân viên xác nhận đã nhận thanh toán MoMo QR'
              : 'Nhân viên từ chối xác nhận thanh toán MoMo QR (chưa nhận được tiền)'),
        },
      });

      await recordActivityLog(
        {
          userId: sid,
          action: approved ? 'VERIFY_MOMO_PAID' : 'VERIFY_MOMO_FAILED',
          entityType: 'ORDER',
          entityId: oid,
          oldData: { paymentStatus: order.paymentStatus },
          newData: { paymentStatus: nextStatus, note },
        },
        tx
      );

      return updatedOrder;
    });
  },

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
          provider: 'MOCK_ONLINE',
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
