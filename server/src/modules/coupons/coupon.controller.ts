import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { couponService } from './coupon.service';

export const couponController = {
  validate: asyncHandler(async (req: Request, res: Response) => {
    const data = await couponService.validateForSubtotal(
      req.body.code,
      req.body.subtotal
    );
    return sendSuccess(res, data);
  }),
  listAdmin: asyncHandler(async (_req: Request, res: Response) => {
    const data = await couponService.listAdmin();
    return sendSuccess(res, data);
  }),
  create: asyncHandler(async (req: Request, res: Response) => {
    const data = await couponService.create(req.body, req.user!.userId);
    return sendSuccess(res, data, 201);
  }),
  update: asyncHandler(async (req: Request, res: Response) => {
    const data = await couponService.update(String(req.params.id), req.body, req.user!.userId);
    return sendSuccess(res, data);
  }),
  delete: asyncHandler(async (req: Request, res: Response) => {
    const data = await couponService.delete(String(req.params.id));
    return sendSuccess(res, data);
  }),
};
