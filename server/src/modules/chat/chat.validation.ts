import { z } from 'zod';

export const PLACEMENT_HINTS = [
  'CENTER',
  'LEFT_WALL',
  'RIGHT_WALL',
  'BY_WINDOW',
  'CORNER',
] as const;

export type PlacementHint = (typeof PLACEMENT_HINTS)[number];

export const chatMessageSchema = z.object({
  sessionId: z
    .string()
    .trim()
    .regex(/^\d+$/, 'Mã phiên hội thoại không hợp lệ')
    .optional(),
  message: z
    .string({ required_error: 'Vui lòng nhập nội dung tin nhắn' })
    .trim()
    .min(1, 'Tin nhắn không được để trống')
    .max(500, 'Tin nhắn tối đa 500 ký tự'),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'model']),
        text: z.string().trim().min(1, 'Nội dung lịch sử không hợp lệ').max(1000),
      })
    )
    .max(10, 'Lịch sử hội thoại tối đa 10 tin nhắn gần nhất')
    .optional()
    .default([]),
});

export const createSessionSchema = z.object({
  title: z.string().trim().min(1).max(150).optional(),
});

export const sessionIdParamSchema = z.object({
  id: z.string().trim().regex(/^\d+$/, 'Mã phiên hội thoại không hợp lệ'),
});

export const tryOnSchema = z.object({
  variantId: z
    .string({ required_error: 'Vui lòng chọn biến thể sản phẩm' })
    .trim()
    .regex(/^\d+$/, 'Mã biến thể sản phẩm không hợp lệ'),
  placementHint: z.enum(PLACEMENT_HINTS).optional(),
});

export type ChatMessageInput = z.infer<typeof chatMessageSchema>;
export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type TryOnInput = z.infer<typeof tryOnSchema>;
