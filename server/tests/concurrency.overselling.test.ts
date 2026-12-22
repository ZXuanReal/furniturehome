import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ORDER_STATUS } from '../src/constants/enums';

/**
 * In-memory atomic database state that faithfully models PostgreSQL row-level
 * conditional UPDATE semantics (single-threaded atomic evaluation per row).
 */
const dbState = {
  stock: 3,
  couponUsed: 0,
  couponLimit: 1,
  orderStatus: 'PENDING' as string,
  exportedLedger: 0,
  restoredLedger: 0,
  orderCount: 0,
};

const mockPrisma = vi.hoisted(() => ({
  cart: { findUnique: vi.fn() },
  coupon: { findUnique: vi.fn() },
  order: {
    create: vi.fn(),
    findUnique: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    updateMany: vi.fn(),
  },
  couponUsage: { create: vi.fn() },
  inventoryTransaction: { create: vi.fn() },
  cartItem: { deleteMany: vi.fn() },
  payment: { updateMany: vi.fn() },
  orderStatusHistory: { create: vi.fn() },
  activityLog: { create: vi.fn() },
  $queryRaw: vi.fn(),
  $transaction: vi.fn(),
}));

vi.mock('../src/config/database', () => ({
  prisma: mockPrisma,
}));

import { orderService, sortItemsByVariantId } from '../src/modules/orders/order.service';

describe('Concurrency Control & Overselling Prevention', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dbState.stock = 3;
    dbState.couponUsed = 0;
    dbState.couponLimit = 1;
    dbState.orderStatus = 'PENDING';
    dbState.exportedLedger = 0;
    dbState.restoredLedger = 0;
    dbState.orderCount = 0;

    // Rollback only this transaction's own writes (like PostgreSQL MVCC, without clobbering other committed txns)
    mockPrisma.$transaction.mockImplementation(async (fn: (tx: unknown) => Promise<unknown>) => {
      const undoOps: Array<() => void> = [];
      const txProxy = {
        ...mockPrisma,
        $queryRaw: async (strings: TemplateStringsArray, ...values: unknown[]) => {
          const sql = strings.join(' ');
          if (sql.includes('UPDATE product_variants') && sql.includes('stock_quantity -')) {
            const qty = Number(values[0]);
            await new Promise((r) => setTimeout(r, Math.random() * 5));
            if (dbState.stock >= qty) {
              dbState.stock -= qty;
              undoOps.push(() => {
                dbState.stock += qty;
              });
              return [{ stock_quantity: dbState.stock }];
            }
            return [];
          }
          if (sql.includes('UPDATE product_variants') && sql.includes('stock_quantity +')) {
            const qty = Number(values[0]);
            dbState.stock += qty;
            undoOps.push(() => {
              dbState.stock -= qty;
            });
            return [{ stock_quantity: dbState.stock }];
          }
          if (sql.includes('UPDATE coupons')) {
            await new Promise((r) => setTimeout(r, Math.random() * 5));
            if (dbState.couponUsed < dbState.couponLimit) {
              dbState.couponUsed += 1;
              undoOps.push(() => {
                dbState.couponUsed -= 1;
              });
              return [{ used_count: dbState.couponUsed }];
            }
            return [];
          }
          return [];
        },
      };
      try {
        return await fn(txProxy);
      } catch (err) {
        for (const undo of undoOps.reverse()) undo();
        throw err;
      }
    });

    mockPrisma.cart.findUnique.mockResolvedValue({
      id: BigInt(1),
      items: [
        {
          variantId: BigInt(101),
          quantity: 1,
          variant: {
            sku: 'SOFA-OAK-01',
            color: 'Oak',
            material: 'Gỗ sồi',
            widthCm: 200,
            depthCm: 90,
            heightCm: 80,
            price: 10000000,
            stockQuantity: 3, // deliberately stale read to prove conditional UPDATE protects stock
            isActive: true,
            product: { name: 'Sofa Bắc Âu', status: 'ACTIVE', images: [] },
          },
        },
      ],
    });

    mockPrisma.order.create.mockImplementation(async () => {
      dbState.orderCount += 1;
      return {
        id: BigInt(dbState.orderCount),
        orderCode: `FH-TEST-${dbState.orderCount}`,
        items: [],
        payments: [],
        statusHistory: [],
      };
    });

    mockPrisma.inventoryTransaction.create.mockImplementation(async (args) => {
      if (args.data.transactionType === 'EXPORT') dbState.exportedLedger += 1;
      if (args.data.transactionType === 'RETURN') dbState.restoredLedger += 1;
      return {};
    });

    mockPrisma.cartItem.deleteMany.mockResolvedValue({});
    mockPrisma.couponUsage.create.mockResolvedValue({});
    mockPrisma.payment.updateMany.mockResolvedValue({});
    mockPrisma.orderStatusHistory.create.mockResolvedValue({});
    mockPrisma.activityLog.create.mockResolvedValue({});

    mockPrisma.$queryRaw.mockImplementation(async (strings: TemplateStringsArray, ...values: unknown[]) => {
      const sql = strings.join(' ');
      if (sql.includes('UPDATE product_variants') && sql.includes('stock_quantity -')) {
        const qty = Number(values[0]);
        // Simulate async I/O overlap across concurrent requests
        await new Promise((r) => setTimeout(r, Math.random() * 5));
        if (dbState.stock >= qty) {
          dbState.stock -= qty;
          return [{ stock_quantity: dbState.stock }];
        }
        return [];
      }
      if (sql.includes('UPDATE product_variants') && sql.includes('stock_quantity +')) {
        const qty = Number(values[0]);
        dbState.stock += qty;
        return [{ stock_quantity: dbState.stock }];
      }
      if (sql.includes('UPDATE coupons')) {
        await new Promise((r) => setTimeout(r, Math.random() * 5));
        if (dbState.couponUsed < dbState.couponLimit) {
          dbState.couponUsed += 1;
          return [{ used_count: dbState.couponUsed }];
        }
        return [];
      }
      return [];
    });
  });

  it('sorts items by variantId ASC to enforce consistent lock order (anti-deadlock)', () => {
    const items = [
      { variantId: BigInt(99) },
      { variantId: BigInt(2) },
      { variantId: BigInt(45) },
      { variantId: BigInt(10) },
    ];
    const sorted = sortItemsByVariantId(items).map((i) => Number(i.variantId));
    expect(sorted).toEqual([2, 10, 45, 99]);
  });

  it('prevents overselling when 20 users order concurrently for stock = 3', async () => {
    const results = await Promise.allSettled(
      Array.from({ length: 20 }, (_, i) =>
        orderService.createOrder(String(i + 1), {
          shippingRecipient: `User ${i + 1}`,
          shippingPhone: '0909123456',
          shippingAddress: '128 Thao Dien, TP.HCM',
          paymentMethod: 'COD',
        })
      )
    );

    const succeeded = results.filter((r) => r.status === 'fulfilled');
    const failed = results.filter((r) => r.status === 'rejected');

    expect(succeeded).toHaveLength(3);
    expect(failed).toHaveLength(17);
    expect(dbState.stock).toBe(0);
    expect(dbState.exportedLedger).toBe(3);
  });

  it('prevents exceeding coupon usageLimit under 10 concurrent orders', async () => {
    dbState.stock = 50;
    dbState.couponLimit = 1;
    mockPrisma.coupon.findUnique.mockResolvedValue({
      id: BigInt(7),
      code: 'ONLYONE',
      discountType: 'FIXED_AMOUNT',
      discountValue: 100000,
      minOrderAmount: 0,
      maxDiscount: null,
      usageLimit: 1,
      usedCount: 0, // stale read
      startAt: new Date(Date.now() - 10000),
      endAt: new Date(Date.now() + 10000),
      isActive: true,
    });

    const results = await Promise.allSettled(
      Array.from({ length: 10 }, (_, i) =>
        orderService.createOrder(String(i + 1), {
          shippingRecipient: `User ${i + 1}`,
          shippingPhone: '0909123456',
          shippingAddress: '128 Thao Dien, TP.HCM',
          paymentMethod: 'COD',
          couponCode: 'ONLYONE',
        })
      )
    );

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(9);
    expect(dbState.couponUsed).toBe(1);
  });

  it('prevents double stock restoration under 10 concurrent cancel calls', async () => {
    dbState.stock = 5;
    dbState.orderStatus = ORDER_STATUS.PENDING;

    mockPrisma.order.findUnique.mockImplementation(async () => ({
      id: BigInt(500),
      orderCode: 'FH-CANCEL-500',
      orderStatus: dbState.orderStatus,
      paymentMethod: 'COD',
      paymentStatus: 'UNPAID',
      items: [{ variantId: BigInt(101), quantity: 2 }],
    }));

    mockPrisma.order.updateMany.mockImplementation(async (args) => {
      await new Promise((r) => setTimeout(r, Math.random() * 5));
      if (dbState.orderStatus === args.where.orderStatus) {
        dbState.orderStatus = args.data.orderStatus;
        return { count: 1 };
      }
      return { count: 0 };
    });

    mockPrisma.order.findUniqueOrThrow.mockImplementation(async () => ({
      id: BigInt(500),
      orderStatus: dbState.orderStatus,
    }));

    const results = await Promise.allSettled(
      Array.from({ length: 10 }, () =>
        orderService.transitionOrderStatus(BigInt(500), BigInt(2), ORDER_STATUS.CANCELLED, 'Cancel test')
      )
    );

    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    expect(results.filter((r) => r.status === 'rejected')).toHaveLength(9);
    // Stock restored only ONCE: 5 + 2 = 7 (not 5 + 20 = 25)
    expect(dbState.stock).toBe(7);
    expect(dbState.restoredLedger).toBe(1);
  });
});
