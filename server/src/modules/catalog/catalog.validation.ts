import { z } from 'zod';

export const categorySchema = z.object({
  parentId: z.string().nullable().optional(),
  name: z.string().trim().min(2).max(150),
  slug: z.string().trim().min(2).max(180).optional(),
  description: z.string().nullable().optional(),
  image: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const brandSchema = z.object({
  name: z.string().trim().min(2).max(150),
  slug: z.string().trim().min(2).max(180).optional(),
  logo: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  isActive: z.boolean().optional(),
});

export const styleSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z.string().trim().min(2).max(150).optional(),
  description: z.string().nullable().optional(),
  image: z.string().nullable().optional(),
});
