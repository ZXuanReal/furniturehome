import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import {
  buildVNPayHashData,
  formatVNPayDate,
  phpUrlEncode,
  removeVietnameseDiacritics,
  signVNPayParams,
  verifyVNPaySignature,
} from '../src/modules/payments/payment.service';
import { signAccessToken } from '../src/utils/jwt';
import { PAYMENT_STATUS, ROLES } from '../src/constants/enums';
import { env } from '../src/config/env';

// Hoisted mock prisma for route-level unit tests without requiring a live Postgres server
const mockPrisma = vi.hoisted(() => ({
  payment: {
    findUnique: vi.fn(),
    findFirst: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateMany: vi.fn(),
  },
  order: {
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    update: vi.fn(),
  },
  orderStatusHistory: {
    create: vi.fn(),
  },
  activityLog: {
    create: vi.fn(),
  },
  $transaction: vi.fn(async (fn: (tx: unknown) => Promise<unknown>) => fn(mockPrisma)),
}));

vi.mock('../src/config/database', () => ({
  prisma: mockPrisma,
}));

// Import app AFTER mocking prisma
import app from '../src/app';

describe('VNPay Utility Helpers', () => {
  it('removes Vietnamese diacritics cleanly for vnp_OrderInfo', () => {
    expect(removeVietnameseDiacritics('Thanh toán đơn hàng FH-ĐẶT-01')).toBe(
      'Thanh toan don hang FH-DAT-01'
    );
  });

  it('formats dates in UTC+7 YYYYMMDDHHmmss', () => {
    const utcDate = new Date('2026-12-22T15:00:00.000Z');
    expect(formatVNPayDate(utcDate)).toBe('20261222220000');
  });

  it('encodes spaces as + to match PHP urlencode()', () => {
    expect(phpUrlEncode('Thanh toan don hang')).toBe('Thanh+toan+don+hang');
  });

  it('builds sorted hash data excluding secure hash and non-vnp keys', () => {
    const hashData = buildVNPayHashData({
      vnp_TxnRef: 'FH001',
      vnp_Amount: 5000000,
      vnp_SecureHash: 'should-ignore',
      vnp_SecureHashType: 'SHA512',
      customKey: 'ignore-me',
      vnp_Empty: '',
    });
    expect(hashData).toBe('vnp_Amount=5000000&vnp_TxnRef=FH001');
  });

  it('signs and verifies HMAC-SHA512 signatures and rejects tampering', () => {
    const secret = 'TEST_SECRET_KEY_123';
    const params: Record<string, string> = {
      vnp_TmnCode: 'O9RGEE41',
      vnp_Amount: '10000000',
      vnp_TxnRef: 'FH20261222001-123',
      vnp_ResponseCode: '00',
      vnp_TransactionStatus: '00',
    };
    const signed = { ...params, vnp_SecureHash: signVNPayParams(params, secret) };

    expect(verifyVNPaySignature(signed, secret)).toBe(true);
    expect(verifyVNPaySignature({ ...signed, vnp_Amount: '100' }, secret)).toBe(false);
    expect(verifyVNPaySignature(signed, 'WRONG_SECRET')).toBe(false);
    expect(verifyVNPaySignature(params, secret)).toBe(false);
  });
});

describe('Payment Endpoints (VNPay IPN / Return & MoMo QR)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) =>
      fn(mockPrisma)
    );
  });

  it('GET /api/v1/payments/vnpay/ipn rejects invalid signature with RspCode 97', async () => {
    const res = await request(app)
      .get('/api/v1/payments/vnpay/ipn')
      .query({ vnp_TxnRef: 'FH001', vnp_Amount: '100000', vnp_SecureHash: 'badhash' });

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ RspCode: '97', Message: 'Invalid Signature' });
  });

  it('GET /api/v1/payments/vnpay/ipn returns RspCode 01 when transaction is missing', async () => {
    const params = {
      vnp_TxnRef: 'MISSING-01',
      vnp_Amount: '50000000',
      vnp_ResponseCode: '00',
      vnp_TransactionStatus: '00',
    };
    const signed = {
      ...params,
      vnp_SecureHash: signVNPayParams(params, env.VNP_HASH_SECRET),
    };
    mockPrisma.payment.findUnique.mockResolvedValue(null);

    const res = await request(app).get('/api/v1/payments/vnpay/ipn').query(signed);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ RspCode: '01', Message: 'Order not found' });
  });

  it('GET /api/v1/payments/vnpay/ipn returns RspCode 04 on amount mismatch', async () => {
    const params = {
      vnp_TxnRef: 'FH-AMT-01',
      vnp_Amount: '100000', // 1,000 VND
      vnp_ResponseCode: '00',
      vnp_TransactionStatus: '00',
    };
    const signed = {
      ...params,
      vnp_SecureHash: signVNPayParams(params, env.VNP_HASH_SECRET),
    };
    mockPrisma.payment.findUnique.mockResolvedValue({
      id: BigInt(1),
      orderId: BigInt(10),
      amount: 500000, // expected 500,000 VND
      status: PAYMENT_STATUS.PENDING,
    });

    const res = await request(app).get('/api/v1/payments/vnpay/ipn').query(signed);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ RspCode: '04', Message: 'Invalid amount' });
  });

  it('GET /api/v1/payments/vnpay/ipn is idempotent (RspCode 02 when already PAID)', async () => {
    const params = {
      vnp_TxnRef: 'FH-PAID-01',
      vnp_Amount: '50000000',
      vnp_ResponseCode: '00',
      vnp_TransactionStatus: '00',
    };
    const signed = {
      ...params,
      vnp_SecureHash: signVNPayParams(params, env.VNP_HASH_SECRET),
    };
    mockPrisma.payment.findUnique.mockResolvedValue({
      id: BigInt(2),
      orderId: BigInt(11),
      amount: 500000,
      status: PAYMENT_STATUS.PAID,
    });

    const res = await request(app).get('/api/v1/payments/vnpay/ipn').query(signed);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ RspCode: '02', Message: 'Order already confirmed' });
    expect(mockPrisma.payment.updateMany).not.toHaveBeenCalled();
  });

  it('GET /api/v1/payments/vnpay/ipn marks payment and order PAID on valid callback', async () => {
    const params = {
      vnp_TxnRef: 'FH-OK-01',
      vnp_Amount: '50000000',
      vnp_ResponseCode: '00',
      vnp_TransactionStatus: '00',
      vnp_TransactionNo: '14567890',
      vnp_BankCode: 'NCB',
    };
    const signed = {
      ...params,
      vnp_SecureHash: signVNPayParams(params, env.VNP_HASH_SECRET),
    };
    mockPrisma.payment.findUnique.mockResolvedValue({
      id: BigInt(3),
      orderId: BigInt(12),
      amount: 500000,
      status: PAYMENT_STATUS.PENDING,
    });
    mockPrisma.payment.updateMany.mockResolvedValue({ count: 1 });
    mockPrisma.order.update.mockResolvedValue({ id: BigInt(12), paymentStatus: 'PAID' });

    const res = await request(app).get('/api/v1/payments/vnpay/ipn').query(signed);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ RspCode: '00', Message: 'Confirm Success' });
    expect(mockPrisma.order.update).toHaveBeenCalledWith({
      where: { id: BigInt(12) },
      data: { paymentStatus: PAYMENT_STATUS.PAID },
    });
  });

  it('POST /api/v1/payments/momo-qr/confirm-sent sets AWAITING_VERIFICATION (not PAID)', async () => {
    const token = signAccessToken({
      userId: '10',
      email: 'customer@furnihome.vn',
      role: ROLES.CUSTOMER,
    });
    mockPrisma.order.findFirst.mockResolvedValue({
      id: BigInt(20),
      orderCode: 'FH-MOMO-20',
      orderStatus: 'PENDING',
      paymentStatus: PAYMENT_STATUS.PENDING,
      totalAmount: 1200000,
    });
    mockPrisma.order.update.mockResolvedValue({
      id: BigInt(20),
      paymentStatus: PAYMENT_STATUS.AWAITING_VERIFICATION,
    });
    mockPrisma.payment.create.mockResolvedValue({
      id: BigInt(99),
      status: PAYMENT_STATUS.AWAITING_VERIFICATION,
    });
    mockPrisma.orderStatusHistory.create.mockResolvedValue({});

    const res = await request(app)
      .post('/api/v1/payments/momo-qr/confirm-sent')
      .set('Authorization', `Bearer ${token}`)
      .send({ orderId: '20', transferNote: 'FURNIHOME FH-MOMO-20' });

    expect(res.status).toBe(200);
    expect(res.body.data.order.paymentStatus).toBe(PAYMENT_STATUS.AWAITING_VERIFICATION);
  });

  it('PATCH /api/v1/staff/orders/:id/verify-payment enforces RBAC (CUSTOMER gets 403)', async () => {
    const customerToken = signAccessToken({
      userId: '10',
      email: 'customer@furnihome.vn',
      role: ROLES.CUSTOMER,
    });
    const res = await request(app)
      .patch('/api/v1/staff/orders/20/verify-payment')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ approved: true });

    expect(res.status).toBe(403);
  });

  it('PATCH /api/v1/staff/orders/:id/verify-payment allows STAFF to mark MoMo PAID', async () => {
    const staffToken = signAccessToken({
      userId: '2',
      email: 'staff@furnihome.vn',
      role: ROLES.STAFF,
    });
    mockPrisma.order.findUnique.mockResolvedValue({
      id: BigInt(20),
      orderStatus: 'PENDING',
      paymentStatus: PAYMENT_STATUS.AWAITING_VERIFICATION,
    });
    mockPrisma.order.update.mockResolvedValue({
      id: BigInt(20),
      paymentStatus: PAYMENT_STATUS.PAID,
    });
    mockPrisma.payment.findFirst.mockResolvedValue({ id: BigInt(99) });
    mockPrisma.payment.update.mockResolvedValue({});
    mockPrisma.orderStatusHistory.create.mockResolvedValue({});
    mockPrisma.activityLog.create.mockResolvedValue({});

    const res = await request(app)
      .patch('/api/v1/staff/orders/20/verify-payment')
      .set('Authorization', `Bearer ${staffToken}`)
      .send({ approved: true });

    expect(res.status).toBe(200);
    expect(res.body.data.paymentStatus).toBe(PAYMENT_STATUS.PAID);
  });
});
