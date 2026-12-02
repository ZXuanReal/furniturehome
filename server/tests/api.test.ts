import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app';
import { serializeData } from '../src/utils/ApiResponse';
import { signAccessToken } from '../src/utils/jwt';
import { isValidOrderTransition } from '../src/modules/orders/order.service';
import { computeCouponDiscount } from '../src/modules/coupons/coupon.service';
import { ORDER_STATUS, ROLES } from '../src/constants/enums';

describe('FurniHome Core Utilities & Business Rules', () => {
  it('serializes BigInt, Date, and Decimal-like objects safely', () => {
    const sample = {
      id: BigInt(42),
      createdAt: new Date('2026-12-02T00:00:00.000Z'),
      price: {
        s: 1,
        e: 7,
        d: [12500000],
        toNumber: () => 12500000,
      },
      nested: [{ variantId: BigInt(7) }],
    };

    const result = serializeData(sample) as Record<string, unknown>;
    expect(result.id).toBe('42');
    expect(result.createdAt).toBe('2026-12-02T00:00:00.000Z');
    expect(result.price).toBe(12500000);
    expect((result.nested as Array<{ variantId: string }>)[0].variantId).toBe('7');
  });

  it('enforces order status state machine transitions', () => {
    expect(isValidOrderTransition(ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED)).toBe(true);
    expect(isValidOrderTransition(ORDER_STATUS.PENDING, ORDER_STATUS.CANCELLED)).toBe(true);
    expect(isValidOrderTransition(ORDER_STATUS.SHIPPING, ORDER_STATUS.COMPLETED)).toBe(true);

    // Invalid backwards or skipped transitions
    expect(isValidOrderTransition(ORDER_STATUS.COMPLETED, ORDER_STATUS.PROCESSING)).toBe(false);
    expect(isValidOrderTransition(ORDER_STATUS.CANCELLED, ORDER_STATUS.CONFIRMED)).toBe(false);
    expect(isValidOrderTransition(ORDER_STATUS.PENDING, ORDER_STATUS.COMPLETED)).toBe(false);
  });

  it('computes coupon discount accurately with caps', () => {
    expect(
      computeCouponDiscount(
        { discountType: 'PERCENTAGE', discountValue: 10, maxDiscount: 1000000 },
        15000000
      )
    ).toBe(1000000);

    expect(
      computeCouponDiscount(
        { discountType: 'PERCENTAGE', discountValue: 10, maxDiscount: 2000000 },
        5000000
      )
    ).toBe(500000);

    expect(
      computeCouponDiscount(
        { discountType: 'FIXED_AMOUNT', discountValue: 500000, maxDiscount: null },
        300000
      )
    ).toBe(300000);
  });
});

describe('FurniHome API Contract, Validation & RBAC', () => {
  it('GET /api/v1/health returns unified success envelope', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('furnihome-api');
  });

  it('blocks unauthenticated requests to protected routes with 401', async () => {
    const res = await request(app).get('/api/v1/cart');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 422 validation error on invalid login payload', async () => {
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'not-an-email', password: '' });
    expect(res.status).toBe(422);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('enforces RBAC: CUSTOMER cannot access /staff/* or /admin/*', async () => {
    const customerToken = signAccessToken({
      userId: '10',
      email: 'customer@furnihome.vn',
      role: ROLES.CUSTOMER,
    });

    const staffRes = await request(app)
      .get('/api/v1/staff/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(staffRes.status).toBe(403);

    const adminRes = await request(app)
      .get('/api/v1/admin/dashboard')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(adminRes.status).toBe(403);
  });

  it('enforces RBAC: STAFF cannot access /admin/*', async () => {
    const staffToken = signAccessToken({
      userId: '2',
      email: 'staff@furnihome.vn',
      role: ROLES.STAFF,
    });

    const adminRes = await request(app)
      .get('/api/v1/admin/products')
      .set('Authorization', `Bearer ${staffToken}`);
    expect(adminRes.status).toBe(403);
  });
});
