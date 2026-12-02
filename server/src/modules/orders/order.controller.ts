import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { orderService } from './order.service';

export const orderController = {
  createOrder: asyncHandler(async (req: Request, res: Response) => {
    const data = await orderService.createOrder(req.user!.userId, req.body);
    return sendSuccess(res, data, 201);
  }),

  listMyOrders: asyncHandler(async (req: Request, res: Response) => {
    const data = await orderService.listMyOrders(
      req.user!.userId,
      req.query.status as string | undefined
    );
    return sendSuccess(res, data);
  }),

  getMyOrderDetail: asyncHandler(async (req: Request, res: Response) => {
    const data = await orderService.getOrderDetail(String(req.params.id), req.user!.userId);
    return sendSuccess(res, data);
  }),

  cancelMyOrder: asyncHandler(async (req: Request, res: Response) => {
    const data = await orderService.cancelByCustomer(
      String(req.params.id),
      req.user!.userId,
      req.body?.reason
    );
    return sendSuccess(res, data);
  }),

  listAdminOrders: asyncHandler(async (req: Request, res: Response) => {
    const result = await orderService.listAllOrders({
      status: req.query.status as string | undefined,
      search: req.query.search as string | undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 15,
    });
    return sendSuccess(res, result.items, 200, result.meta);
  }),

  getAdminOrderDetail: asyncHandler(async (req: Request, res: Response) => {
    const data = await orderService.getOrderDetail(String(req.params.id));
    return sendSuccess(res, data);
  }),

  updateStatusByAdmin: asyncHandler(async (req: Request, res: Response) => {
    const data = await orderService.transitionOrderStatus(
      BigInt(String(req.params.id)),
      BigInt(req.user!.userId),
      req.body.status,
      req.body.note
    );
    return sendSuccess(res, data);
  }),
};
