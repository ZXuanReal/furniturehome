import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import {
  computeReviewSummary,
  detectFlaggedContent,
} from '../src/modules/reviews/review.routes';
import { signAccessToken } from '../src/utils/jwt';
import { ORDER_STATUS, ROLES } from '../src/constants/enums';

const mockPrisma = vi.hoisted(() => ({
  review: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  orderItem: {
    findUnique: vi.fn(),
  },
  productComment: {
    findMany: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
  activityLog: {
    create: vi.fn(),
  },
}));

vi.mock('../src/config/database', () => ({
  prisma: mockPrisma,
}));

import app from '../src/app';

describe('Review Helpers', () => {
  it('detects flagged profanity/scam keywords cleanly', () => {
    expect(detectFlaggedContent('Sản phẩm này đẹp và chắc chắn lắm')).toBe(false);
    expect(detectFlaggedContent('Shop lừa đảo giao hàng giả')).toBe(true);
    expect(detectFlaggedContent('scam website')).toBe(true);
    expect(detectFlaggedContent(null)).toBe(false);
  });

  it('computes avgRating and 5..1 star distribution accurately', () => {
    const summary = computeReviewSummary([5, 5, 4, 3, 5]);
    expect(summary.total).toBe(5);
    expect(summary.avgRating).toBe(4.4);
    expect(summary.distribution).toEqual([
      { star: 5, count: 3 },
      { star: 4, count: 1 },
      { star: 3, count: 1 },
      { star: 2, count: 0 },
      { star: 1, count: 0 },
    ]);
  });

  it('handles empty ratings safely', () => {
    const summary = computeReviewSummary([]);
    expect(summary.total).toBe(0);
    expect(summary.avgRating).toBe(0);
  });
});

describe('Reviews & Product Comments API', () => {
  const customerToken = signAccessToken({
    userId: '10',
    email: 'customer@furnihome.vn',
    role: ROLES.CUSTOMER,
  });
  const otherCustomerToken = signAccessToken({
    userId: '99',
    email: 'other@furnihome.vn',
    role: ROLES.CUSTOMER,
  });
  const adminToken = signAccessToken({
    userId: '1',
    email: 'admin@furnihome.vn',
    role: ROLES.ADMIN,
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects rating outside [1..5] with 422', async () => {
    const res = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: '1', orderItemId: '5', rating: 6, comment: 'Quá tốt' });

    expect(res.status).toBe(422);
  });

  it('forbids reviewing another user order item (403)', async () => {
    mockPrisma.orderItem.findUnique.mockResolvedValue({
      id: BigInt(5),
      order: { userId: BigInt(10), orderStatus: ORDER_STATUS.COMPLETED },
      variant: { productId: BigInt(1) },
      review: null,
    });

    const res = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${otherCustomerToken}`)
      .send({ productId: '1', orderItemId: '5', rating: 5 });

    expect(res.status).toBe(403);
  });

  it('blocks reviewing an uncompleted order (400)', async () => {
    mockPrisma.orderItem.findUnique.mockResolvedValue({
      id: BigInt(5),
      order: { userId: BigInt(10), orderStatus: ORDER_STATUS.SHIPPING },
      variant: { productId: BigInt(1) },
      review: null,
    });

    const res = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: '1', orderItemId: '5', rating: 5 });

    expect(res.status).toBe(400);
  });

  it('blocks duplicate review for same orderItemId (409)', async () => {
    mockPrisma.orderItem.findUnique.mockResolvedValue({
      id: BigInt(5),
      order: { userId: BigInt(10), orderStatus: ORDER_STATUS.COMPLETED },
      variant: { productId: BigInt(1) },
      review: { id: BigInt(1) },
    });

    const res = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: '1', orderItemId: '5', rating: 5 });

    expect(res.status).toBe(409);
  });

  it('auto-flags review containing abusive keyword as FLAGGED', async () => {
    mockPrisma.orderItem.findUnique.mockResolvedValue({
      id: BigInt(6),
      order: { userId: BigInt(10), orderStatus: ORDER_STATUS.COMPLETED },
      variant: { productId: BigInt(1) },
      review: null,
    });
    mockPrisma.review.create.mockImplementation(async ({ data }) => ({
      id: BigInt(100),
      ...data,
    }));

    const res = await request(app)
      .post('/api/v1/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ productId: '1', orderItemId: '6', rating: 1, comment: 'Shop lừa đảo' });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe('FLAGGED');
  });

  it('allows owner to update review and blocks non-owner (403)', async () => {
    mockPrisma.review.findUnique.mockResolvedValue({
      id: BigInt(10),
      userId: BigInt(10),
      comment: 'Cũ',
    });
    mockPrisma.review.update.mockResolvedValue({
      id: BigInt(10),
      rating: 4,
      comment: 'Cập nhật mới',
      status: 'VISIBLE',
    });

    const denied = await request(app)
      .patch('/api/v1/reviews/10')
      .set('Authorization', `Bearer ${otherCustomerToken}`)
      .send({ comment: 'Hack' });
    expect(denied.status).toBe(403);

    const ok = await request(app)
      .patch('/api/v1/reviews/10')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ rating: 4, comment: 'Cập nhật mới' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.comment).toBe('Cập nhật mới');
  });

  it('filters reviews by star and hasImage while keeping summary over all visible reviews', async () => {
    mockPrisma.review.findMany
      .mockResolvedValueOnce([{ rating: 5 }, { rating: 4 }, { rating: 2 }]) // summary query
      .mockResolvedValueOnce([
        {
          id: BigInt(1),
          userId: BigInt(10),
          productId: BigInt(1),
          rating: 5,
          comment: 'Rất đẹp',
          imageUrl: '/uploads/sofa.jpg',
          status: 'VISIBLE',
          staffReply: 'Cảm ơn bạn!',
          repliedAt: new Date(),
          createdAt: new Date(),
          user: { fullName: 'An', avatar: null },
          replier: { fullName: 'Admin' },
        },
      ]);
    mockPrisma.review.count.mockResolvedValue(1);

    const res = await request(app)
      .get('/api/v1/products/1/reviews')
      .query({ star: '5', hasImage: 'true', sort: 'highest' });

    expect(res.status).toBe(200);
    expect(res.body.data.total).toBe(3); // summary across all visible
    expect(res.body.data.avgRating).toBe(3.7);
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].staffReply).toBe('Cảm ơn bạn!');
    expect(res.body.meta.total).toBe(1); // filtered total
  });

  it('allows Admin to reply to a review and records activity log', async () => {
    mockPrisma.review.update.mockResolvedValue({
      id: BigInt(10),
      staffReply: 'Cảm ơn bạn đã tin chọn FurniHome!',
    });
    mockPrisma.activityLog.create.mockResolvedValue({});

    const res = await request(app)
      .post('/api/v1/admin/reviews/10/reply')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reply: 'Cảm ơn bạn đã tin chọn FurniHome!' });

    expect(res.status).toBe(200);
    expect(mockPrisma.activityLog.create).toHaveBeenCalledTimes(1);
  });

  it('supports posting a product comment and blocks non-owner delete (403)', async () => {
    mockPrisma.productComment.create.mockResolvedValue({
      id: BigInt(50),
      productId: BigInt(1),
      parentId: null,
      userId: BigInt(10),
      content: 'Sản phẩm này có sẵn màu xám không?',
      status: 'VISIBLE',
      createdAt: new Date(),
      user: {
        id: BigInt(10),
        fullName: 'Khách hàng',
        avatar: null,
        role: { name: 'CUSTOMER' },
      },
    });

    const createRes = await request(app)
      .post('/api/v1/products/1/comments')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ content: 'Sản phẩm này có sẵn màu xám không?' });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.content).toContain('màu xám');

    mockPrisma.productComment.findUnique.mockResolvedValue({
      id: BigInt(50),
      userId: BigInt(10),
    });
    const delDenied = await request(app)
      .delete('/api/v1/comments/50')
      .set('Authorization', `Bearer ${otherCustomerToken}`);
    expect(delDenied.status).toBe(403);

    mockPrisma.productComment.delete.mockResolvedValue({});
    const delOk = await request(app)
      .delete('/api/v1/comments/50')
      .set('Authorization', `Bearer ${customerToken}`);
    expect(delOk.status).toBe(200);
  });
});
