import { z } from 'zod';

export const createInventoryTxSchema = z.object({
  variantId: z.string().min(1),
  transactionType: z.enum(['IMPORT', 'EXPORT', 'ADJUSTMENT', 'RETURN']),
  quantity: z.coerce.number().int().refine((v) => v !== 0, 'Số lượng thay đổi phải khác 0'),
  reason: z.string().trim().min(3, 'Vui lòng nhập lý do điều chỉnh kho'),
});

export const createInventoryRequestSchema = z.object({
  variantId: z.string().min(1),
  requestedQty: z.coerce.number().int().min(1, 'Số lượng yêu cầu tối thiểu là 1'),
  reason: z.string().trim().min(3).optional(),
});

export const reviewInventoryRequestSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED']),
  adminNote: z.string().optional(),
});
