import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { wishlistService } from './wishlist.service';

export const wishlistController = {
  getWishlist: asyncHandler(async (req: Request, res: Response) => {
    const data = await wishlistService.getWishlist(req.user!.userId);
    return sendSuccess(res, data);
  }),
  addProduct: asyncHandler(async (req: Request, res: Response) => {
    const data = await wishlistService.addProduct(req.user!.userId, req.body.productId);
    return sendSuccess(res, data);
  }),
  removeProduct: asyncHandler(async (req: Request, res: Response) => {
    const data = await wishlistService.removeProduct(
      req.user!.userId,
      String(req.params.productId)
    );
    return sendSuccess(res, data);
  }),
};
