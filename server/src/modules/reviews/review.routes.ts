import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/database';
import { ORDER_STATUS, ROLES } from '../../constants/enums';
import { authenticate } from '../../middlewares/auth.middleware';
import { authorize } from '../../middlewares/role.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { ApiError } from '../../utils/ApiError';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { recordActivityLog } from '../../utils/activityLogger';

const createReviewSchema = z.object({
  productId: z.string().min(1),
  orderItemId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional(),
  imageUrl: z.string().trim().nullable().optional(),
});

export const publicReviewRouter = Router();
publicReviewRouter.get(
  '/products/:id/reviews',
  asyncHandler(async (req: Request, res: Response) => {
    const pid = BigInt(String(req.params.id));
    const reviews = await prisma.review.findMany({
      where: { productId: pid, status: 'VISIBLE' },
      include: { user: { select: { fullName: true, avatar: true } } },
      orderBy: { createdAt: 'desc' },
    });

    const total = reviews.length;
    const avgRating =
      total > 0
        ? Number((reviews.reduce((s, r) => s + r.rating, 0) / total).toFixed(1))
        : 0;
    const distribution = [5, 4, 3, 2, 1].map((star) => ({
      star,
      count: reviews.filter((r) => r.rating === star).length,
    }));

    return sendSuccess(res, {
      avgRating,
      total,
      distribution,
      items: reviews.map((r) => ({
        id: r.id.toString(),
        userId: r.userId.toString(),
        userName: r.user.fullName,
        userAvatar: r.user.avatar,
        productId: r.productId.toString(),
        rating: r.rating,
        comment: r.comment,
        imageUrl: r.imageUrl,
        status: r.status,
        createdAt: r.createdAt,
      })),
    });
  })
);

export const customerReviewRouter = Router();
customerReviewRouter.use(authenticate);

customerReviewRouter.post(
  '/',
  validate(createReviewSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const uid = BigInt(req.user!.userId);
    const oidItem = BigInt(req.body.orderItemId);
    const pid = BigInt(req.body.productId);

    const orderItem = await prisma.orderItem.findUnique({
      where: { id: oidItem },
      include: {
        order: true,
        variant: true,
        review: true,
      },
    });

    if (!orderItem || orderItem.order.userId !== uid) {
      throw ApiError.forbidden('Bạn chỉ có thể đánh giá sản phẩm từ đơn hàng của chính mình');
    }

    if (orderItem.order.orderStatus !== ORDER_STATUS.COMPLETED) {
      throw ApiError.badRequest('Chỉ được đánh giá sau khi đơn hàng đã giao thành công');
    }

    if (orderItem.review) {
      throw ApiError.conflict('Sản phẩm trong đơn hàng này đã được đánh giá');
    }

    const review = await prisma.review.create({
      data: {
        userId: uid,
        productId: orderItem.variant?.productId ?? pid,
        orderItemId: oidItem,
        rating: req.body.rating,
        comment: req.body.comment ?? null,
        imageUrl: req.body.imageUrl ?? null,
        status: 'VISIBLE',
      },
    });

    return sendSuccess(res, review, 201);
  })
);

customerReviewRouter.get(
  '/my-reviews',
  asyncHandler(async (req: Request, res: Response) => {
    const reviews = await prisma.review.findMany({
      where: { userId: BigInt(req.user!.userId) },
      include: {
        product: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, reviews);
  })
);

export const adminReviewRouter = Router();
adminReviewRouter.use(authenticate, authorize(ROLES.ADMIN));

adminReviewRouter.get(
  '/',
  asyncHandler(async (_req: Request, res: Response) => {
    const reviews = await prisma.review.findMany({
      include: {
        user: { select: { fullName: true, email: true } },
        product: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, reviews);
  })
);

adminReviewRouter.patch(
  '/:id/status',
  validate(z.object({ status: z.enum(['VISIBLE', 'HIDDEN']) })),
  asyncHandler(async (req: Request, res: Response) => {
    const rid = BigInt(String(req.params.id));
    const updated = await prisma.review.update({
      where: { id: rid },
      data: { status: req.body.status },
    });
    await recordActivityLog({
      userId: BigInt(req.user!.userId),
      action: 'MODERATE_REVIEW',
      entityType: 'REVIEW',
      entityId: rid,
      newData: { status: req.body.status },
    });
    return sendSuccess(res, updated);
  })
);
