import { z } from 'zod';

export const createOrderSchema = z.object({
  addressId: z.string().nullable().optional(),
  shippingRecipient: z.string().trim().min(2, 'Vui lòng nhập tên người nhận'),
  shippingPhone: z.string().trim().min(8, 'Số điện thoại không hợp lệ'),
  shippingAddress: z.string().trim().min(5, 'Vui lòng nhập địa chỉ giao hàng'),
  paymentMethod: z.enum(['COD', 'VNPAY', 'MOMO_QR', 'MOCK_ONLINE']),
  couponCode: z.string().trim().nullable().optional(),
  shippingFee: z.coerce.number().min(0).optional(),
  note: z.string().nullable().optional(),
  cartItemIds: z.array(z.string().regex(/^\d+$/)).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum([
    'PENDING',
    'CONFIRMED',
    'PROCESSING',
    'SHIPPING',
    'COMPLETED',
    'CANCELLED',
  ]),
  note: z.string().optional(),
});

export const addOrderNoteSchema = z.object({
  internalNote: z.string().trim().min(1, 'Vui lòng nhập ghi chú'),
});
