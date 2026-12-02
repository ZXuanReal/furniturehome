import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { inventoryService } from './inventory.service';

export const inventoryController = {
  getStock: asyncHandler(async (req: Request, res: Response) => {
    const data = await inventoryService.listVariantsStock({
      search: req.query.search as string | undefined,
      lowStockOnly: req.query.lowStockOnly === 'true',
    });
    return sendSuccess(res, data);
  }),
  getLowStock: asyncHandler(async (_req: Request, res: Response) => {
    const data = await inventoryService.listVariantsStock({ lowStockOnly: true });
    return sendSuccess(res, data);
  }),
  getTransactions: asyncHandler(async (_req: Request, res: Response) => {
    const data = await inventoryService.listTransactions();
    return sendSuccess(res, data);
  }),
  createTransaction: asyncHandler(async (req: Request, res: Response) => {
    const data = await inventoryService.createTransaction(req.body, req.user!.userId);
    return sendSuccess(res, data, 201);
  }),
  listRequests: asyncHandler(async (_req: Request, res: Response) => {
    const data = await inventoryService.listInventoryRequests();
    return sendSuccess(res, data);
  }),
  createRequest: asyncHandler(async (req: Request, res: Response) => {
    const data = await inventoryService.createInventoryRequest(req.body, req.user!.userId);
    return sendSuccess(res, data, 201);
  }),
  reviewRequest: asyncHandler(async (req: Request, res: Response) => {
    const data = await inventoryService.reviewInventoryRequest(
      String(req.params.id),
      req.body,
      req.user!.userId
    );
    return sendSuccess(res, data);
  }),
};
