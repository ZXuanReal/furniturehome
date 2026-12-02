import { Request, Response, Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middlewares/auth.middleware';
import { validate } from '../../middlewares/validate.middleware';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { paymentService } from './payment.service';

const router = Router();
router.use(authenticate);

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
