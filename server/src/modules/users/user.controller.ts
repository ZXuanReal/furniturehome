import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { userService } from './user.service';

export const userController = {
  getMe: asyncHandler(async (req: Request, res: Response) => {
    const data = await userService.getProfile(req.user!.userId);
    return sendSuccess(res, data);
  }),

  updateMe: asyncHandler(async (req: Request, res: Response) => {
    const data = await userService.updateProfile(req.user!.userId, req.body);
    return sendSuccess(res, data);
  }),

  listAddresses: asyncHandler(async (req: Request, res: Response) => {
    const data = await userService.listAddresses(req.user!.userId);
    return sendSuccess(res, data);
  }),

  createAddress: asyncHandler(async (req: Request, res: Response) => {
    const data = await userService.createAddress(req.user!.userId, req.body);
    return sendSuccess(res, data, 201);
  }),

  updateAddress: asyncHandler(async (req: Request, res: Response) => {
    const data = await userService.updateAddress(
      req.user!.userId,
      String(req.params.id),
      req.body
    );
    return sendSuccess(res, data);
  }),

  deleteAddress: asyncHandler(async (req: Request, res: Response) => {
    const data = await userService.deleteAddress(req.user!.userId, String(req.params.id));
    return sendSuccess(res, data);
  }),
};
