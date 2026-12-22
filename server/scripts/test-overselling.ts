/**
 * Real PostgreSQL Concurrency Proof Script
 * Run when PostgreSQL is up:
 *   cd server && npx tsx scripts/test-overselling.ts
 *
 * Creates N distinct temporary users (each with its own cart containing 1 unit
 * of the same ProductVariant), fires N concurrent orders simultaneously,
 * asserts strictly INITIAL_STOCK succeed and final stock === 0, then cleans up.
 */
import { prisma } from '../src/config/database';
import { orderService } from '../src/modules/orders/order.service';

async function main() {
  const CONCURRENCY = 20;
  const INITIAL_STOCK = 2;

  const variant = await prisma.productVariant.findFirst({
    where: { isActive: true },
    include: { product: true },
  });
  if (!variant) {
    throw new Error('Không tìm thấy ProductVariant nào. Hãy chạy prisma db seed trước.');
  }

  const customerRole = await prisma.role.findUnique({ where: { name: 'CUSTOMER' } });
  if (!customerRole) {
    throw new Error('Không tìm thấy role CUSTOMER.');
  }

  const originalStock = variant.stockQuantity;
  const runId = Date.now();
  const createdUserIds: bigint[] = [];
  const createdOrderIds: bigint[] = [];

  console.log(
    `[Setup] Variant #${variant.id} (${variant.sku}) | stock gốc=${originalStock} -> đặt thử=${INITIAL_STOCK} | N=${CONCURRENCY} users & requests đồng thời`
  );

  try {
    await prisma.productVariant.update({
      where: { id: variant.id },
      data: { stockQuantity: INITIAL_STOCK },
    });

    // Create CONCURRENCY distinct users, each with its own cart & 1 item
    for (let i = 0; i < CONCURRENCY; i++) {
      const email = `oversell-test-${runId}-${i}@furnihome.local`;
      const user = await prisma.user.create({
        data: {
          roleId: customerRole.id,
          fullName: `Oversell Tester ${i + 1}`,
          email,
          passwordHash: 'not-used-for-login',
          status: 'ACTIVE',
        },
      });
      createdUserIds.push(user.id);

      const cart = await prisma.cart.create({ data: { userId: user.id } });
      await prisma.cartItem.create({
        data: { cartId: cart.id, variantId: variant.id, quantity: 1 },
      });
    }

    // Fire all CONCURRENCY orders simultaneously
    const results = await Promise.allSettled(
      createdUserIds.map((uid, idx) =>
        orderService.createOrder(uid.toString(), {
          shippingRecipient: `Concurrency Test #${idx + 1}`,
          shippingPhone: '0909000000',
          shippingAddress: '128 Thao Dien, TP.HCM',
          paymentMethod: 'COD',
          note: `[OVERSALE-TEST-${runId}]`,
        })
      )
    );

    const succeeded = results.filter(
      (r): r is PromiseFulfilledResult<Awaited<ReturnType<typeof orderService.createOrder>>> =>
        r.status === 'fulfilled'
    );
    const failed = results.filter((r) => r.status === 'rejected') as PromiseRejectedResult[];

    for (const s of succeeded) createdOrderIds.push(s.value.id);

    const finalVariant = await prisma.productVariant.findUniqueOrThrow({
      where: { id: variant.id },
    });
    const exportTxCount = await prisma.inventoryTransaction.count({
      where: {
        referenceType: 'ORDER',
        referenceId: { in: createdOrderIds },
        transactionType: 'EXPORT',
      },
    });

    const sampleError = failed[0]?.reason?.message ?? 'N/A';
    console.log(
      `[Result] Thành công: ${succeeded.length} | Thất bại: ${failed.length} | Tồn kho còn lại: ${finalVariant.stockQuantity} | Số log EXPORT: ${exportTxCount}`
    );
    console.log(`[Sample rejected reason] ${sampleError}`);

    if (
      succeeded.length !== INITIAL_STOCK ||
      finalVariant.stockQuantity !== 0 ||
      exportTxCount !== INITIAL_STOCK
    ) {
      throw new Error(
        `OVERSELLING DETECTED! expected succeeded=${INITIAL_STOCK}, got ${succeeded.length}; final stock=${finalVariant.stockQuantity}; exportTxCount=${exportTxCount}`
      );
    }

    console.log(`[PASS] Chứng minh thành công: 0 bán vượt tồn kho trên PostgreSQL thực!`);
  } finally {
    // Cleanup test orders, inventory transactions, carts, test users, and restore stock
    if (createdOrderIds.length > 0) {
      await prisma.inventoryTransaction.deleteMany({
        where: { referenceType: 'ORDER', referenceId: { in: createdOrderIds } },
      });
      await prisma.order.deleteMany({ where: { id: { in: createdOrderIds } } });
    }
    if (createdUserIds.length > 0) {
      await prisma.user.deleteMany({ where: { id: { in: createdUserIds } } });
    }
    await prisma.productVariant.update({
      where: { id: variant.id },
      data: { stockQuantity: originalStock },
    });
    console.log(`[Cleanup] Đã xóa dữ liệu test và khôi phục stock gốc=${originalStock}.`);
  }
}

main()
  .catch((err) => {
    console.error('[FAIL]', err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
