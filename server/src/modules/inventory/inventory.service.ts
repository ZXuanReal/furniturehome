import { prisma } from '../../config/database';
import { ApiError } from '../../utils/ApiError';
import { recordActivityLog } from '../../utils/activityLogger';

export const inventoryService = {
  async listVariantsStock(query: { search?: string; lowStockOnly?: boolean }) {
    const variants = await prisma.productVariant.findMany({
      where: {
        isActive: true,
        ...(query.search
          ? {
              OR: [
                { sku: { contains: query.search, mode: 'insensitive' } },
                { product: { name: { contains: query.search, mode: 'insensitive' } } },
              ],
            }
          : {}),
      },
      include: {
        product: {
          include: {
            category: { select: { name: true } },
            images: { orderBy: [{ isPrimary: 'desc' }], take: 1 },
          },
        },
      },
      orderBy: [{ stockQuantity: 'asc' }, { id: 'asc' }],
    });

    const formatted = variants.map((v) => ({
      id: v.id.toString(),
      productId: v.productId.toString(),
      productName: v.product.name,
      categoryName: v.product.category.name,
      imageUrl: v.product.images[0]?.imageUrl ?? null,
      sku: v.sku,
      color: v.color,
      material: v.material,
      price: Number(v.price),
      stockQuantity: v.stockQuantity,
      minStockLevel: v.minStockLevel,
      stockStatus:
        v.stockQuantity === 0
          ? 'OUT_OF_STOCK'
          : v.stockQuantity <= v.minStockLevel
          ? 'LOW_STOCK'
          : 'IN_STOCK',
    }));

    return query.lowStockOnly
      ? formatted.filter((v) => v.stockStatus !== 'IN_STOCK')
      : formatted;
  },

  async listTransactions(limit = 100) {
    const txs = await prisma.inventoryTransaction.findMany({
      take: limit,
      include: {
        variant: { include: { product: { select: { name: true } } } },
        user: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return txs.map((t) => ({
      id: t.id.toString(),
      variantId: t.variantId.toString(),
      sku: t.variant.sku,
      productName: t.variant.product.name,
      performedBy: t.user.fullName,
      transactionType: t.transactionType,
      quantity: t.quantity,
      stockBefore: t.stockBefore,
      stockAfter: t.stockAfter,
      referenceType: t.referenceType,
      reason: t.reason,
      createdAt: t.createdAt,
    }));
  },

  async createTransaction(
    input: {
      variantId: string;
      transactionType: 'IMPORT' | 'EXPORT' | 'ADJUSTMENT' | 'RETURN';
      quantity: number;
      reason: string;
    },
    actorId: string
  ) {
    const vid = BigInt(input.variantId);
    const uid = BigInt(actorId);

    return prisma.$transaction(async (tx) => {
      const variant = await tx.productVariant.findUnique({ where: { id: vid } });
      if (!variant) throw ApiError.notFound('Không tìm thấy biến thể sản phẩm');

      let delta = input.quantity;
      if (input.transactionType === 'IMPORT' || input.transactionType === 'RETURN') {
        delta = Math.abs(input.quantity);
      } else if (input.transactionType === 'EXPORT') {
        delta = -Math.abs(input.quantity);
      }

      const updatedRows = await tx.$queryRaw<Array<{ stock_quantity: number }>>`
        UPDATE product_variants
        SET stock_quantity = stock_quantity + ${delta}
        WHERE id = ${vid}
          AND stock_quantity + ${delta} >= 0
        RETURNING stock_quantity
      `;

      if (updatedRows.length === 0) {
        throw ApiError.conflict(
          `Tồn kho sau điều chỉnh không thể âm (hiện tại: ${variant.stockQuantity})`
        );
      }

      const stockAfter = updatedRows[0].stock_quantity;
      const stockBefore = stockAfter - delta;

      const updated = await tx.productVariant.findUniqueOrThrow({ where: { id: vid } });

      const invTx = await tx.inventoryTransaction.create({
        data: {
          variantId: vid,
          userId: uid,
          transactionType: input.transactionType,
          quantity: delta,
          stockBefore,
          stockAfter,
          referenceType: 'MANUAL',
          reason: input.reason,
        },
      });

      await recordActivityLog(
        {
          userId: uid,
          action: `INVENTORY_${input.transactionType}`,
          entityType: 'PRODUCT_VARIANT',
          entityId: vid,
          oldData: { stockQuantity: stockBefore },
          newData: { stockQuantity: stockAfter, reason: input.reason },
        },
        tx
      );

      return { variant: updated, transaction: invTx };
    });
  },

  async listInventoryRequests() {
    const reqs = await prisma.inventoryRequest.findMany({
      include: {
        variant: { include: { product: { select: { name: true } } } },
        requester: { select: { fullName: true } },
        reviewer: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return reqs.map((r) => ({
      id: r.id.toString(),
      variantId: r.variantId.toString(),
      sku: r.variant.sku,
      productName: r.variant.product.name,
      currentStock: r.variant.stockQuantity,
      requestedByName: r.requester.fullName,
      reviewedByName: r.reviewer?.fullName ?? null,
      requestedQty: r.requestedQty,
      reason: r.reason,
      status: r.status,
      adminNote: r.adminNote,
      createdAt: r.createdAt,
    }));
  },

  async createInventoryRequest(
    input: { variantId: string; requestedQty: number; reason?: string },
    staffId: string
  ) {
    const vid = BigInt(input.variantId);
    const variant = await prisma.productVariant.findUnique({ where: { id: vid } });
    if (!variant) throw ApiError.notFound('Không tìm thấy biến thể sản phẩm');

    return prisma.inventoryRequest.create({
      data: {
        variantId: vid,
        requestedBy: BigInt(staffId),
        requestedQty: input.requestedQty,
        reason: input.reason ?? 'Đề xuất nhập bổ sung hàng sắp hết',
      },
    });
  },

  async reviewInventoryRequest(
    id: string,
    input: { status: 'APPROVED' | 'REJECTED'; adminNote?: string },
    adminId: string
  ) {
    const rid = BigInt(id);
    const aid = BigInt(adminId);

    return prisma.$transaction(async (tx) => {
      const req = await tx.inventoryRequest.findUnique({
        where: { id: rid },
        include: { variant: true },
      });
      if (!req) throw ApiError.notFound('Không tìm thấy yêu cầu nhập kho');
      if (req.status !== 'PENDING') {
        throw ApiError.badRequest('Yêu cầu này đã được xử lý trước đó');
      }

      // Atomic guard so concurrent reviews cannot approve the same request twice
      const guard = await tx.inventoryRequest.updateMany({
        where: { id: rid, status: 'PENDING' },
        data: {
          status: input.status,
          reviewedBy: aid,
          adminNote: input.adminNote ?? null,
        },
      });
      if (guard.count === 0) {
        throw ApiError.conflict('Yêu cầu này đã được xử lý trước đó');
      }

      const updatedReq = await tx.inventoryRequest.findUniqueOrThrow({ where: { id: rid } });

      if (input.status === 'APPROVED') {
        const updatedRows = await tx.$queryRaw<Array<{ stock_quantity: number }>>`
          UPDATE product_variants
          SET stock_quantity = stock_quantity + ${req.requestedQty}
          WHERE id = ${req.variantId}
          RETURNING stock_quantity
        `;
        const stockAfter = updatedRows[0].stock_quantity;
        const stockBefore = stockAfter - req.requestedQty;
        await tx.inventoryTransaction.create({
          data: {
            variantId: req.variantId,
            userId: aid,
            transactionType: 'IMPORT',
            quantity: req.requestedQty,
            stockBefore,
            stockAfter,
            referenceType: 'INVENTORY_REQUEST',
            referenceId: req.id,
            reason: `Duyệt yêu cầu nhập kho #${req.id}`,
          },
        });
      }

      await recordActivityLog(
        {
          userId: aid,
          action: `INVENTORY_REQUEST_${input.status}`,
          entityType: 'INVENTORY_REQUEST',
          entityId: rid,
          newData: input,
        },
        tx
      );

      return updatedReq;
    });
  },
};
