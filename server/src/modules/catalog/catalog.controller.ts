import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { catalogService } from './catalog.service';

export const catalogController = {
  getCategories: asyncHandler(async (_req: Request, res: Response) => {
    const data = await catalogService.listCategories(false);
    return sendSuccess(res, data);
  }),
  getAdminCategories: asyncHandler(async (_req: Request, res: Response) => {
    const data = await catalogService.listCategories(true);
    return sendSuccess(res, data);
  }),
  createCategory: asyncHandler(async (req: Request, res: Response) => {
    const data = await catalogService.createCategory(req.body, req.user!.userId);
    return sendSuccess(res, data, 201);
  }),
  updateCategory: asyncHandler(async (req: Request, res: Response) => {
    const data = await catalogService.updateCategory(String(req.params.id), req.body, req.user!.userId);
    return sendSuccess(res, data);
  }),
  deleteCategory: asyncHandler(async (req: Request, res: Response) => {
    const data = await catalogService.deleteCategory(String(req.params.id), req.user!.userId);
    return sendSuccess(res, data);
  }),

  getBrands: asyncHandler(async (_req: Request, res: Response) => {
    const data = await catalogService.listBrands(false);
    return sendSuccess(res, data);
  }),
  getAdminBrands: asyncHandler(async (_req: Request, res: Response) => {
    const data = await catalogService.listBrands(true);
    return sendSuccess(res, data);
  }),
  createBrand: asyncHandler(async (req: Request, res: Response) => {
    const data = await catalogService.createBrand(req.body, req.user!.userId);
    return sendSuccess(res, data, 201);
  }),
  updateBrand: asyncHandler(async (req: Request, res: Response) => {
    const data = await catalogService.updateBrand(String(req.params.id), req.body, req.user!.userId);
    return sendSuccess(res, data);
  }),
  deleteBrand: asyncHandler(async (req: Request, res: Response) => {
    const data = await catalogService.deleteBrand(String(req.params.id));
    return sendSuccess(res, data);
  }),

  getStyles: asyncHandler(async (_req: Request, res: Response) => {
    const data = await catalogService.listStyles();
    return sendSuccess(res, data);
  }),
  createStyle: asyncHandler(async (req: Request, res: Response) => {
    const data = await catalogService.createStyle(req.body, req.user!.userId);
    return sendSuccess(res, data, 201);
  }),
  updateStyle: asyncHandler(async (req: Request, res: Response) => {
    const data = await catalogService.updateStyle(String(req.params.id), req.body, req.user!.userId);
    return sendSuccess(res, data);
  }),
  deleteStyle: asyncHandler(async (req: Request, res: Response) => {
    const data = await catalogService.deleteStyle(String(req.params.id));
    return sendSuccess(res, data);
  }),
};
