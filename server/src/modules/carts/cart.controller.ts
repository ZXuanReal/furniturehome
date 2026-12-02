import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { cartService } from './cart.service';

export const cartController = {
  getCart: asyncHandler(async (req: Request, res: Response) => {
    const data = await cartService.getCart(req.user!.userId);
    return sendSuccess(res, data);
  }),
  addItem: asyncHandler(async (req: Request, res: Response) => {
    const data = await cartService.addItem(
      req.user!.userId,
      req.body.variantId,
      req.body.quantity
    );
    return sendSuccess(res, data);
  }),
  updateItem: asyncHandler(async (req: Request, res: Response) => {
    const data = await cartService.updateItem(
      req.user!.userId,
      String(req.params.id),
      req.body.quantity
    );
    return sendSuccess(res, data);
  }),
  removeItem: asyncHandler(async (req: Request, res: Response) => {
    const data = await cartService.removeItem(req.user!.userId, String(req.params.id));
    return sendSuccess(res, data);
  }),
  clearCart: asyncHandler(async (req: Request, res: Response) => {
    const data = await cartService.clearCart(req.user!.userId);
    return sendSuccess(res, data);
  }),
};
