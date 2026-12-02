import { z } from 'zod';

const variantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(2).max(80),
  color: z.string().trim().max(80).nullable().optional(),
  colorHex: z.string().trim().max(20).nullable().optional(),
  material: z.string().trim().max(120).nullable().optional(),
  widthCm: z.coerce.number().positive().nullable().optional(),
  heightCm: z.coerce.number().positive().nullable().optional(),
  depthCm: z.coerce.number().positive().nullable().optional(),
  price: z.coerce.number().positive('Giá bán phải lớn hơn 0'),
  originalPrice: z.coerce.number().positive().nullable().optional(),
  stockQuantity: z.coerce.number().int().min(0).default(0),
  minStockLevel: z.coerce.number().int().min(0).default(5),
  isActive: z.boolean().optional().default(true),
});

const imageInputSchema = z.object({
  imageUrl: z.string().trim().min(1),
  variantId: z.string().nullable().optional(),
  isPrimary: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().optional().default(0),
});

export const createProductSchema = z.object({
  categoryId: z.string().min(1),
  brandId: z.string().nullable().optional(),
  name: z.string().trim().min(2).max(200),
  slug: z.string().trim().min(2).max(220).optional(),
  description: z.string().nullable().optional(),
  specifications: z.record(z.unknown()).nullable().optional(),
  warrantyMonths: z.coerce.number().int().min(0).default(12),
  status: z.enum(['ACTIVE', 'INACTIVE', 'OUT_OF_STOCK']).optional().default('ACTIVE'),
  isFeatured: z.boolean().optional().default(false),
  styleIds: z.array(z.string()).optional().default([]),
  variants: z.array(variantInputSchema).min(1, 'Sản phẩm cần ít nhất 1 biến thể'),
  images: z.array(imageInputSchema).optional().default([]),
});

export const updateProductSchema = createProductSchema.partial();

export const productQuerySchema = z.object({
  search: z.string().optional(),
  category: z.string().optional(),
  brandId: z.string().optional(),
  style: z.string().optional(),
  material: z.string().optional(),
  color: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
  maxWidth: z.coerce.number().optional(),
  maxDepth: z.coerce.number().optional(),
  maxHeight: z.coerce.number().optional(),
  featured: z
    .string()
    .optional()
    .transform((v) => (v === 'true' ? true : v === 'false' ? false : undefined)),
  sort: z
    .enum(['newest', 'price_asc', 'price_desc', 'best_seller'])
    .optional()
    .default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(12),
});
