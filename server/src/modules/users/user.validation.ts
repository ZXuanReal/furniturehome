import { z } from 'zod';

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(150).optional(),
  phone: z.string().trim().max(20).nullable().optional(),
  avatar: z.string().trim().nullable().optional(),
});

export const addressSchema = z.object({
  recipientName: z.string().trim().min(2, 'Vui lòng nhập tên người nhận').max(150),
  phone: z.string().trim().min(8, 'Số điện thoại không hợp lệ').max(20),
  province: z.string().trim().min(2).max(100),
  district: z.string().trim().min(2).max(100),
  ward: z.string().trim().min(1).max(100),
  streetAddress: z.string().trim().min(3, 'Vui lòng nhập địa chỉ cụ thể'),
  isDefault: z.boolean().optional(),
});
