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

const FLAGGED_KEYWORDS = ['lừa đảo', 'lua dao', 'scam', 'địt', 'đụ', 'dm ', 'vcl', 'cặc', 'lồn'];

export function detectFlaggedContent(text?: string | null): boolean {
  if (!text) return false;
  const normalized = text.toLowerCase();
  return FLAGGED_KEYWORDS.some((kw) => normalized.includes(kw));
}

export function computeReviewSummary(ratings: number[]) {
  const total = ratings.length;
  const avgRating =
    total > 0 ? Number((ratings.reduce((sum, r) => sum + r, 0) / total).toFixed(1)) : 0;
  const distribution = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: ratings.filter((r) => r === star).length,
  }));
  return { avgRating, total, distribution };
}

const createReviewSchema = z.object({
  productId: z.string().min(1),
  orderItemId: z.string().min(1),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(2000).optional(),
  imageUrl: z.string().trim().nullable().optional(),
});

const updateReviewSchema = z.object({
  rating: z.coerce.number().int().min(1).max(5).optional(),
  comment: z.string().trim().max(2000).nullable().optional(),
  imageUrl: z.string().trim().nullable().optional(),
});

const replyReviewSchema = z.object({
  reply: z.string().trim().min(1, 'Vui lòng nhập nội dung phản hồi').max(2000),
});

const createCommentSchema = z.object({
  content: z.string().trim().min(2, 'Nội dung bình luận quá ngắn').max(1500),
  parentId: z.string().nullable().optional(),
});

export const publicReviewRouter = Router();

// GET /api/v1/products/:id/reviews?star=5&hasImage=true&sort=newest|highest|lowest&page=1&limit=10
publicReviewRouter.get(
  '/products/:id/reviews',
  asyncHandler(async (req: Request, res: Response) => {
    const pid = BigInt(String(req.params.id));
    const starFilter = req.query.star ? Number(req.query.star) : undefined;
    const hasImage = req.query.hasImage === 'true';
    const sort = String(req.query.sort || 'newest');
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 10)));

    // Fetch all VISIBLE reviews for accurate summary stats regardless of filter/pagination
    const allVisible = await prisma.review.findMany({
      where: { productId: pid, status: 'VISIBLE' },
      select: { rating: true },
    });
    const summary = computeReviewSummary(allVisible.map((r) => r.rating));

    const where: Record<string, unknown> = {
      productId: pid,
      status: 'VISIBLE',
    };
    if (starFilter && starFilter >= 1 && starFilter <= 5) {
      where.rating = starFilter;
    }
    if (hasImage) {
      where.imageUrl = { not: null };
    }

    const orderBy =
      sort === 'highest'
        ? [{ rating: 'desc' as const }, { createdAt: 'desc' as const }]
        : sort === 'lowest'
        ? [{ rating: 'asc' as const }, { createdAt: 'desc' as const }]
        : [{ createdAt: 'desc' as const }];

    const [filteredTotal, reviews] = await Promise.all([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        include: {
          user: { select: { fullName: true, avatar: true } },
          replier: { select: { fullName: true } },
        },
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return sendSuccess(
      res,
      {
        ...summary,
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
          staffReply: r.staffReply,
          repliedByName: r.replier?.fullName ?? null,
          repliedAt: r.repliedAt,
          createdAt: r.createdAt,
        })),
      },
      200,
      {
        page,
        limit,
        total: filteredTotal,
        totalPages: Math.max(1, Math.ceil(filteredTotal / limit)),
      }
    );
  })
);

// GET /api/v1/products/:id/comments (Public Q&A and comments with 1-level replies)
publicReviewRouter.get(
  '/products/:id/comments',
  asyncHandler(async (req: Request, res: Response) => {
    const pid = BigInt(String(req.params.id));
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 20)));

    const where = { productId: pid, parentId: null, status: 'VISIBLE' };
    const [total, comments] = await Promise.all([
      prisma.productComment.count({ where }),
      prisma.productComment.findMany({
        where,
        include: {
          user: { select: { id: true, fullName: true, avatar: true, role: { select: { name: true } } } },
          replies: {
            where: { status: 'VISIBLE' },
            include: {
              user: { select: { id: true, fullName: true, avatar: true, role: { select: { name: true } } } },
            },
            orderBy: { createdAt: 'asc' },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return sendSuccess(
      res,
      comments.map((c) => ({
        id: c.id.toString(),
        productId: c.productId.toString(),
        userId: c.userId.toString(),
        userName: c.user.fullName,
        userAvatar: c.user.avatar,
        userRole: c.user.role.name,
        content: c.content,
        status: c.status,
        createdAt: c.createdAt,
        replies: c.replies.map((rp) => ({
          id: rp.id.toString(),
          parentId: rp.parentId?.toString() ?? null,
          userId: rp.userId.toString(),
          userName: rp.user.fullName,
          userAvatar: rp.user.avatar,
          userRole: rp.user.role.name,
          content: rp.content,
          status: rp.status,
          createdAt: rp.createdAt,
        })),
      })),
      200,
      {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      }
    );
  })
);

// POST /api/v1/products/:id/comments (Authenticated customer/staff/admin)
publicReviewRouter.post(
  '/products/:id/comments',
  authenticate,
  validate(createCommentSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const pid = BigInt(String(req.params.id));
    const uid = BigInt(req.user!.userId);
    const parentId = req.body.parentId ? BigInt(String(req.body.parentId)) : null;

    if (parentId) {
      const parent = await prisma.productComment.findUnique({ where: { id: parentId } });
      if (!parent || parent.productId !== pid) {
        throw ApiError.notFound('Không tìm thấy bình luận gốc để phản hồi');
      }
    }

    const status = detectFlaggedContent(req.body.content) ? 'FLAGGED' : 'VISIBLE';

    const comment = await prisma.productComment.create({
      data: {
        productId: pid,
        userId: uid,
        parentId,
        content: req.body.content,
        status,
      },
      include: {
        user: { select: { id: true, fullName: true, avatar: true, role: { select: { name: true } } } },
      },
    });

    return sendSuccess(
      res,
      {
        id: comment.id.toString(),
        productId: comment.productId.toString(),
        parentId: comment.parentId?.toString() ?? null,
        userId: comment.userId.toString(),
        userName: comment.user.fullName,
        userAvatar: comment.user.avatar,
        userRole: comment.user.role.name,
        content: comment.content,
        status: comment.status,
        createdAt: comment.createdAt,
        replies: [],
      },
      201
    );
  })
);

// DELETE /api/v1/comments/:id (Owner or STAFF/ADMIN)
publicReviewRouter.delete(
  '/comments/:id',
  authenticate,
  asyncHandler(async (req: Request, res: Response) => {
    const cid = BigInt(String(req.params.id));
    const uid = BigInt(req.user!.userId);
    const comment = await prisma.productComment.findUnique({ where: { id: cid } });
    if (!comment) throw ApiError.notFound('Không tìm thấy bình luận');

    const isPrivileged = req.user!.role === ROLES.ADMIN || req.user!.role === ROLES.STAFF;
    if (comment.userId !== uid && !isPrivileged) {
      throw ApiError.forbidden('Bạn không có quyền xóa bình luận này');
    }

    await prisma.productComment.delete({ where: { id: cid } });
    return sendSuccess(res, { deleted: true });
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

    const status = detectFlaggedContent(req.body.comment) ? 'FLAGGED' : 'VISIBLE';

    const review = await prisma.review.create({
      data: {
        userId: uid,
        productId: orderItem.variant?.productId ?? pid,
        orderItemId: oidItem,
        rating: req.body.rating,
        comment: req.body.comment ?? null,
        imageUrl: req.body.imageUrl ?? null,
        status,
      },
    });

    return sendSuccess(res, review, 201);
  })
);

customerReviewRouter.patch(
  '/:id',
  validate(updateReviewSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const rid = BigInt(String(req.params.id));
    const uid = BigInt(req.user!.userId);

    const existing = await prisma.review.findUnique({ where: { id: rid } });
    if (!existing) throw ApiError.notFound('Không tìm thấy đánh giá');
    if (existing.userId !== uid) {
      throw ApiError.forbidden('Bạn chỉ có thể chỉnh sửa đánh giá của chính mình');
    }

    const nextComment =
      req.body.comment !== undefined ? req.body.comment : existing.comment;
    const nextStatus = detectFlaggedContent(nextComment) ? 'FLAGGED' : 'VISIBLE';

    const updated = await prisma.review.update({
      where: { id: rid },
      data: {
        ...(req.body.rating !== undefined ? { rating: req.body.rating } : {}),
        ...(req.body.comment !== undefined ? { comment: req.body.comment } : {}),
        ...(req.body.imageUrl !== undefined ? { imageUrl: req.body.imageUrl } : {}),
        status: nextStatus,
      },
    });

    return sendSuccess(res, updated);
  })
);

customerReviewRouter.delete(
  '/:id',
  asyncHandler(async (req: Request, res: Response) => {
    const rid = BigInt(String(req.params.id));
    const uid = BigInt(req.user!.userId);

    const existing = await prisma.review.findUnique({ where: { id: rid } });
    if (!existing) throw ApiError.notFound('Không tìm thấy đánh giá');
    if (existing.userId !== uid && req.user!.role !== ROLES.ADMIN) {
      throw ApiError.forbidden('Bạn không có quyền xóa đánh giá này');
    }

    await prisma.review.delete({ where: { id: rid } });
    return sendSuccess(res, { deleted: true });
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
adminReviewRouter.use(authenticate, authorize(ROLES.ADMIN, ROLES.STAFF));

adminReviewRouter.get(
  '/',
  asyncHandler(async (req: Request, res: Response) => {
    const statusFilter = req.query.status ? String(req.query.status) : undefined;
    const where =
      statusFilter && ['VISIBLE', 'HIDDEN', 'FLAGGED'].includes(statusFilter)
        ? { status: statusFilter }
        : {};

    const reviews = await prisma.review.findMany({
      where,
      include: {
        user: { select: { fullName: true, email: true } },
        replier: { select: { fullName: true } },
        product: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(
      res,
      reviews.map((r) => ({
        ...r,
        repliedByName: r.replier?.fullName ?? null,
      }))
    );
  })
);

adminReviewRouter.patch(
  '/:id/status',
  authorize(ROLES.ADMIN),
  validate(z.object({ status: z.enum(['VISIBLE', 'HIDDEN', 'FLAGGED']) })),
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

adminReviewRouter.post(
  '/:id/reply',
  validate(replyReviewSchema),
  asyncHandler(async (req: Request, res: Response) => {
    const rid = BigInt(String(req.params.id));
    const aid = BigInt(req.user!.userId);
    const updated = await prisma.review.update({
      where: { id: rid },
      data: {
        staffReply: req.body.reply,
        repliedBy: aid,
        repliedAt: new Date(),
      },
    });
    await recordActivityLog({
      userId: aid,
      action: 'REPLY_REVIEW',
      entityType: 'REVIEW',
      entityId: rid,
      newData: { staffReply: req.body.reply },
    });
    return sendSuccess(res, updated);
  })
);

// GET /api/v1/admin/reviews/comments?status=ALL|VISIBLE|HIDDEN|FLAGGED
adminReviewRouter.get(
  '/comments',
  asyncHandler(async (req: Request, res: Response) => {
    const statusFilter = req.query.status ? String(req.query.status) : undefined;
    const where =
      statusFilter && ['VISIBLE', 'HIDDEN', 'FLAGGED'].includes(statusFilter)
        ? { status: statusFilter }
        : {};

    const comments = await prisma.productComment.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            role: { select: { name: true } },
          },
        },
        product: { select: { id: true, name: true, slug: true } },
        parent: { select: { id: true, content: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(
      res,
      comments.map((c) => ({
        id: c.id.toString(),
        productId: c.productId.toString(),
        parentId: c.parentId?.toString() ?? null,
        parentContent: c.parent?.content ?? null,
        userId: c.userId.toString(),
        userName: c.user.fullName,
        userEmail: c.user.email,
        userRole: c.user.role.name,
        productName: c.product.name,
        productSlug: c.product.slug,
        content: c.content,
        status: c.status,
        createdAt: c.createdAt,
      }))
    );
  })
);

// PATCH /api/v1/admin/reviews/comments/:id/status
adminReviewRouter.patch(
  '/comments/:id/status',
  authorize(ROLES.ADMIN),
  validate(z.object({ status: z.enum(['VISIBLE', 'HIDDEN', 'FLAGGED']) })),
  asyncHandler(async (req: Request, res: Response) => {
    const cid = BigInt(String(req.params.id));
    const updated = await prisma.productComment.update({
      where: { id: cid },
      data: { status: req.body.status },
    });
    await recordActivityLog({
      userId: BigInt(req.user!.userId),
      action: 'MODERATE_COMMENT',
      entityType: 'PRODUCT_COMMENT',
      entityId: cid,
      newData: { status: req.body.status },
    });
    return sendSuccess(res, updated);
  })
);
