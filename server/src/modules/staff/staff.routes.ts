import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/database';
import { ORDER_STATUS, ROLES } from '../../constants/enums';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { inventoryController } from '../inventory/inventory.controller';
import { createInventoryRequestSchema } from '../inventory/inventory.validation';
import { orderService } from '../orders/order.service';
import { addOrderNoteSchema, updateOrderStatusSchema } from '../orders/order.validation';
import { paymentService } from '../payments/payment.service';

const router = Router();
router.use(authenticate, authorize(ROLES.STAFF, ROLES.ADMIN));

// 1. Staff Dashboard
router.get(
  '/dashboard',
  asyncHandler(async (_req: Request, res: Response) => {
    const [
      pendingCount,
      confirmedCount,
      processingCount,
      shippingCount,
      openTicketsCount,
      pendingReturnsCount,
      recentOrders,
      allVariants,
    ] = await Promise.all([
      prisma.order.count({ where: { orderStatus: ORDER_STATUS.PENDING } }),
      prisma.order.count({ where: { orderStatus: ORDER_STATUS.CONFIRMED } }),
      prisma.order.count({ where: { orderStatus: ORDER_STATUS.PROCESSING } }),
      prisma.order.count({ where: { orderStatus: ORDER_STATUS.SHIPPING } }),
      prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      prisma.returnRequest.count({ where: { status: { in: ['PENDING', 'REVIEWING'] } } }),
      prisma.order.findMany({
        take: 8,
        include: {
          customer: { select: { fullName: true, phone: true } },
          items: { select: { productName: true, quantity: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.productVariant.findMany({
        where: { isActive: true },
        select: { stockQuantity: true, minStockLevel: true },
      }),
    ]);

    const lowStockCount = allVariants.filter(
      (v) => v.stockQuantity <= v.minStockLevel
    ).length;

    return sendSuccess(res, {
      kpis: {
        pendingOrders: pendingCount,
        confirmedOrders: confirmedCount,
        processingOrders: processingCount,
        shippingOrders: shippingCount,
        openTickets: openTicketsCount,
        pendingReturns: pendingReturnsCount,
        lowStockVariants: lowStockCount,
      },
      recentOrders,
    });
  })
);

// 2. Staff Orders
router.get(
  '/orders',
  asyncHandler(async (req: Request, res: Response) => {
    const result = await orderService.listAllOrders({
      status: req.query.status as string | undefined,
      search: req.query.search as string | undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 15,
    });
    return sendSuccess(res, result.items, 200, result.meta);
  })
);

router.get(
  '/orders/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const data = await orderService.getOrderDetail(String(req.params.id));
    return sendSuccess(res, data);
  })
);

router.patch(
  '/orders/:id/status',
  validate(updateOrderStatusSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await orderService.transitionOrderStatus(
      BigInt(String(req.params.id)),
      BigInt(req.user!.userId),
      req.body.status,
      req.body.note
    );
    return sendSuccess(res, data);
  })
);

router.post(
  '/orders/:id/notes',
  validate(addOrderNoteSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await orderService.addInternalNote(
      String(req.params.id),
      req.body.internalNote,
      req.user!.userId
    );
    return sendSuccess(res, data);
  })
);

router.patch(
  '/orders/:id/verify-payment',
  validate(
    z.object({
      approved: z.boolean(),
      note: z.string().trim().max(500).optional(),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await paymentService.verifyMoMoPaymentByStaff(
      String(req.params.id),
      req.user!.userId,
      req.body.approved,
      req.body.note
    );
    return sendSuccess(res, data);
  })
);

// 3. Staff Inventory (read-only stock + restock requests)
router.get('/inventory', inventoryController.getStock);
router.get('/inventory/low-stock', inventoryController.getLowStock);
router.get('/inventory-requests', inventoryController.listRequests);
router.post(
  '/inventory-requests',
  validate(createInventoryRequestSchema),
  inventoryController.createRequest
);

// 4. Staff Support Tickets
router.get(
  '/support-tickets',
  asyncHandler(async (_req: Request, res: Response) => {
    const tickets = await prisma.supportTicket.findMany({
      include: {
        customer: { select: { id: true, fullName: true, email: true, phone: true } },
        assignedStaff: { select: { id: true, fullName: true } },
        order: { select: { id: true, orderCode: true, orderStatus: true, totalAmount: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, tickets);
  })
);

router.patch(
  '/support-tickets/:id',
  validate(
    z.object({
      status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
      staffReply: z.string().trim().min(1).optional(),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await prisma.supportTicket.update({
      where: { id: BigInt(String(req.params.id)) },
      data: {
        ...(req.body.status ? { status: req.body.status } : {}),
        ...(req.body.staffReply !== undefined ? { staffReply: req.body.staffReply } : {}),
        assignedStaffId: BigInt(req.user!.userId),
      },
    });
    return sendSuccess(res, updated);
  })
);

// 5. Staff Returns Initial Review
router.get(
  '/returns',
  asyncHandler(async (_req: Request, res: Response) => {
    const returns = await prisma.returnRequest.findMany({
      include: {
        order: { select: { orderCode: true, totalAmount: true } },
        customer: { select: { fullName: true, phone: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, returns);
  })
);

router.post(
  '/returns/:id/review',
  validate(z.object({ resolutionNote: z.string().trim().min(3) })),
  asyncHandler(async (req: Request, res: Response) => {
    const updated = await prisma.returnRequest.update({
      where: { id: BigInt(String(req.params.id)) },
      data: {
        status: 'REVIEWING',
        resolutionNote: req.body.resolutionNote,
      },
    });
    return sendSuccess(res, updated);
  })
);

export default router;
