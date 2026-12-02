import { Request, Response } from 'express';
import { asyncHandler } from '../../utils/asyncHandler';
import { sendSuccess } from '../../utils/ApiResponse';
import { productService } from './product.service';

export const productController = {
  listPublic: asyncHandler(async (req: Request, res: Response) => {
    const result = await productService.listPublic(req.query as never);
    return sendSuccess(res, result.items, 200, result.meta);
  }),

  getFilters: asyncHandler(async (_req: Request, res: Response) => {
    const data = await productService.getFilterMetadata();
    return sendSuccess(res, data);
  }),

  compare: asyncHandler(async (req: Request, res: Response) => {
    const ids = String(req.query.ids ?? '');
    const data = await productService.compareProducts(ids);
    return sendSuccess(res, data);
  }),

  getDetail: asyncHandler(async (req: Request, res: Response) => {
    const data = await productService.getDetail(String(req.params.slugOrId));
    return sendSuccess(res, data);
  }),

  getVariants: asyncHandler(async (req: Request, res: Response) => {
    const data = await productService.getVariants(String(req.params.id));
    return sendSuccess(res, data);
  }),

  listAdmin: asyncHandler(async (req: Request, res: Response) => {
    const result = await productService.listAdmin({
      search: req.query.search as string | undefined,
      status: req.query.status as string | undefined,
      page: req.query.page ? Number(req.query.page) : 1,
      limit: req.query.limit ? Number(req.query.limit) : 15,
    });
    return sendSuccess(res, result.items, 200, result.meta);
  }),

  createProduct: asyncHandler(async (req: Request, res: Response) => {
    const data = await productService.createProduct(req.body, req.user!.userId);
    return sendSuccess(res, data, 201);
  }),

  updateProduct: asyncHandler(async (req: Request, res: Response) => {
    const data = await productService.updateProduct(String(req.params.id), req.body, req.user!.userId);
    return sendSuccess(res, data);
  }),

  deleteProduct: asyncHandler(async (req: Request, res: Response) => {
    const data = await productService.deleteProduct(String(req.params.id), req.user!.userId);
    return sendSuccess(res, data);
  }),
};
