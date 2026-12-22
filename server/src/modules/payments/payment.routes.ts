import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { paymentService } from './payment.service';

const router = Router();

// Public VNPay callbacks (must NOT require Bearer auth)
router.get(
  '/vnpay/return',
  asyncHandler(async (req: Request, res: Response) => {
    const query: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.query)) {
      if (typeof v === 'string') query[k] = v;
    }
    const data = await paymentService.handleVNPayReturn(query);
    return sendSuccess(res, data);
  })
);

router.get(
  '/vnpay/ipn',
  asyncHandler(async (req: Request, res: Response) => {
    const query: Record<string, string> = {};
    for (const [k, v] of Object.entries(req.query)) {
      if (typeof v === 'string') query[k] = v;
    }
    // VNPay requires raw { RspCode, Message } JSON envelope
    const result = await paymentService.handleVNPayIPN(query);
    return res.status(200).json(result);
  })
);

// Authenticated customer payment actions
router.use(authenticate);

router.post(
  '/vnpay/create-url',
  validate(z.object({ orderId: z.string().min(1) })),
  asyncHandler(async (req: Request, res: Response) => {
    const ip =
      (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      '127.0.0.1';
    const data = await paymentService.createVNPayUrl(req.body.orderId, req.user!.userId, ip);
    return sendSuccess(res, data);
  })
);

router.post(
  '/momo-qr/confirm-sent',
  validate(
    z.object({
      orderId: z.string().min(1),
      transferNote: z.string().trim().max(150).optional(),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await paymentService.confirmMoMoSent(
      req.body.orderId,
      req.user!.userId,
      req.body.transferNote
    );
    return sendSuccess(res, data);
  })
);

router.post(
  '/mock-confirm',
  validate(
    z.object({
      orderId: z.string().min(1),
      simulateSuccess: z.boolean().optional().default(true),
    })
  ),
  asyncHandler(async (req: Request, res: Response) => {
    const data = await paymentService.confirmMockPayment(
      req.body.orderId,
      req.user!.userId,
      req.body.simulateSuccess
    );
    return sendSuccess(res, data);
  })
);

export default router;
