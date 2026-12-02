import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/database';
import { ROLES } from '../../constants/enums';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { uploadImage } from '../../middlewares/upload.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { recordActivityLog } from '../../utils/activityLogger';

// Customer Support Tickets
export const supportTicketRouter = Router();
supportTicketRouter.use(authenticate);

supportTicketRouter.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const tickets = await prisma.supportTicket.findMany({
      where: { customerId: BigInt(req.user!.userId) },
      include: {
        order: { select: { orderCode: true } },
        assignedStaff: { select: { fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, tickets);
  })
);

supportTicketRouter.post(
  '/',
  validate(
    z.object({
      orderId: z.string().nullable().optional(),
      category: z.enum(['PRODUCT', 'ORDER', 'PAYMENT', 'RETURN', 'WARRANTY']).default('PRODUCT'),
      subject: z.string().trim().min(3).max(200),
      message: z.string().trim().min(5),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const ticket = await prisma.supportTicket.create({
      data: {
        customerId: BigInt(req.user!.userId),
        orderId: req.body.orderId ? BigInt(req.body.orderId) : null,
        category: req.body.category,
        subject: req.body.subject,
        message: req.body.message,
      },
    });
    return sendSuccess(res, ticket, 201);
  })
);

// Customer Return Requests
export const returnRouter = Router();
returnRouter.use(authenticate);

returnRouter.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const list = await prisma.returnRequest.findMany({
      where: { customerId: BigInt(req.user!.userId) },
      include: { order: { select: { orderCode: true, totalAmount: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, list);
  })
);

returnRouter.post(
  '/',
  validate(
    z.object({
      orderId: z.string().min(1),
      reason: z.string().trim().min(5),
      evidenceImage: z.string().nullable().optional(),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const uid = BigInt(req.user!.userId);
    const oid = BigInt(req.body.orderId);
    const order = await prisma.order.findFirst({ where: { id: oid, userId: uid } });
    if (!order) throw ApiError.notFound('Không tìm thấy đơn hàng');

    const created = await prisma.returnRequest.create({
      data: {
        orderId: oid,
        customerId: uid,
        reason: req.body.reason,
        evidenceImage: req.body.evidenceImage ?? null,
      },
    });
    return sendSuccess(res, created, 201);
  })
);

// Customer Warranty Requests
export const warrantyRouter = Router();
warrantyRouter.use(authenticate);

warrantyRouter.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const list = await prisma.warrantyRequest.findMany({
      where: { orderItem: { order: { userId: BigInt(req.user!.userId) } } },
      include: {
        orderItem: {
          select: {
            productName: true,
            sku: true,
            order: { select: { orderCode: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, list);
  })
);

warrantyRouter.post(
  '/',
  validate(
    z.object({
      orderItemId: z.string().min(1),
      reason: z.string().trim().min(5),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const uid = BigInt(req.user!.userId);
    const item = await prisma.orderItem.findUnique({
      where: { id: BigInt(req.body.orderItemId) },
      include: { order: true },
    });
    if (!item || item.order.userId !== uid) {
      throw ApiError.forbidden('Không tìm thấy sản phẩm thuộc đơn hàng của bạn');
    }

    const created = await prisma.warrantyRequest.create({
      data: {
        orderItemId: item.id,
        reason: req.body.reason,
      },
    });
    return sendSuccess(res, created, 201);
  })
);

// Admin Returns & Warranties Approval
export const adminAfterSalesRouter = Router();
adminAfterSalesRouter.use(authenticate, authorize(ROLES.ADMIN));

adminAfterSalesRouter.get(
  '/returns',
  asyncHandler(async (_req: Request, res: Response) => {
    const items = await prisma.returnRequest.findMany({
      include: {
        order: { select: { orderCode: true, totalAmount: true } },
        customer: { select: { fullName: true, phone: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, items);
  })
);

adminAfterSalesRouter.patch(
  '/returns/:id',
  validate(
    z.object({
      status: z.enum(['REVIEWING', 'APPROVED', 'REJECTED', 'COMPLETED']),
      resolutionNote: z.string().optional(),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const id = BigInt(String(req.params.id));
    const updated = await prisma.returnRequest.update({
      where: { id },
      data: {
        status: req.body.status,
        resolutionNote: req.body.resolutionNote ?? null,
        approvedBy: BigInt(req.user!.userId),
      },
    });
    await recordActivityLog({
      userId: BigInt(req.user!.userId),
      action: `RETURN_${req.body.status}`,
      entityType: 'RETURN_REQUEST',
      entityId: id,
      newData: req.body,
    });
    return sendSuccess(res, updated);
  })
);

adminAfterSalesRouter.get(
  '/warranties',
  asyncHandler(async (_req: Request, res: Response) => {
    const items = await prisma.warrantyRequest.findMany({
      include: {
        orderItem: {
          include: {
            order: {
              select: {
                orderCode: true,
                customer: { select: { fullName: true, phone: true } },
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, items);
  })
);

adminAfterSalesRouter.patch(
  '/warranties/:id',
  validate(
    z.object({
      status: z.enum(['IN_PROGRESS', 'RESOLVED', 'REJECTED']),
      resolutionNote: z.string().optional(),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const id = BigInt(String(req.params.id));
    const updated = await prisma.warrantyRequest.update({
      where: { id },
      data: {
        status: req.body.status,
        resolutionNote: req.body.resolutionNote ?? null,
        handledBy: BigInt(req.user!.userId),
      },
    });
    await recordActivityLog({
      userId: BigInt(req.user!.userId),
      action: `WARRANTY_${req.body.status}`,
      entityType: 'WARRANTY_REQUEST',
      entityId: id,
      newData: req.body,
    });
    return sendSuccess(res, updated);
  })
);

// Upload Endpoint
export const uploadRouter = Router();
uploadRouter.post(
  '/',
  authenticate,
  uploadImage.single('image'),
  asyncHandler(async (req: Request, res: Response) => {
    if (!req.file) {
      throw ApiError.badRequest('Vui lòng chọn tệp hình ảnh');
    }
    return sendSuccess(res, {
      imageUrl: `/uploads/${req.file.filename}`,
      filename: req.file.filename,
    });
  })
);
