import { z } from 'zod';

export const validateCouponSchema = z.object({
  code: z.string().trim().min(1, 'Vui lòng nhập mã giảm giá'),
  subtotal: z.coerce.number().min(0),
});

export const couponSchema = z
  .object({
    code: z.string().trim().min(3).max(50),
    discountType: z.enum(['PERCENTAGE', 'FIXED_AMOUNT']),
    discountValue: z.coerce.number().positive(),
    minOrderAmount: z.coerce.number().min(0).default(0),
    maxDiscount: z.coerce.number().positive().nullable().optional(),
    usageLimit: z.coerce.number().int().positive().nullable().optional(),
    startAt: z.string().datetime(),
    endAt: z.string().datetime(),
    isActive: z.boolean().optional().default(true),
  })
  .refine((d) => new Date(d.endAt) > new Date(d.startAt), {
    message: 'Ngày kết thúc phải sau ngày bắt đầu',
    path: ['endAt'],
  });
