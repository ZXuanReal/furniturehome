import type { components } from './schema';

export type RoleName = components['schemas']['RoleName'];
export type OrderStatus = components['schemas']['OrderStatus'];
export type PaymentMethod = components['schemas']['PaymentMethod'] | 'VNPAY' | 'MOMO_QR';
export type PaymentStatus = components['schemas']['PaymentStatus'] | 'AWAITING_VERIFICATION';

export type UserDTO = components['schemas']['UserDTO'];
export type AuthTokensResponse = components['schemas']['AuthTokensResponse'];
export type AddressDTO = components['schemas']['AddressDTO'];
export type CategoryDTO = Omit<components['schemas']['CategoryDTO'], 'children'> & {
  _count?: { products: number };
  children?: CategoryDTO[];
};
export type BrandDTO = components['schemas']['BrandDTO'] & {
  _count?: { products: number };
};
export type StyleDTO = components['schemas']['StyleDTO'] & {
  _count?: { productStyles: number };
};
export type ProductVariantDTO = components['schemas']['ProductVariantDTO'];
export type ProductImageDTO = components['schemas']['ProductImageDTO'];

export type ProductDTO = components['schemas']['ProductDTO'] & {
  coordinatedProducts?: ProductDTO[];
  reviews?: ReviewDTO[];
};

export type CartItemDTO = Omit<components['schemas']['CartItemDTO'], 'variant'> & {
  variant: ProductVariantDTO;
};
export type CartDTO = Omit<components['schemas']['CartDTO'], 'items'> & {
  items: CartItemDTO[];
};
export type OrderItemDTO = components['schemas']['OrderItemDTO'] & {
  productId?: string | null;
  review?: { id: string; rating: number } | null;
};
export type OrderStatusHistoryDTO = components['schemas']['OrderStatusHistoryDTO'];
export type PaymentDTO = components['schemas']['PaymentDTO'];
export type OrderDTO = Omit<
  components['schemas']['OrderDTO'],
  'items' | 'customer' | 'paymentMethod' | 'paymentStatus'
> & {
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  items?: OrderItemDTO[];
  customer?: Partial<UserDTO>;
  processor?: { id: string; fullName: string } | null;
};

export type CouponDTO = components['schemas']['CouponDTO'];
export type ReviewDTO = components['schemas']['ReviewDTO'] & {
  userAvatar?: string | null;
  staffReply?: string | null;
  repliedByName?: string | null;
  repliedAt?: string | null;
};

export interface ProductCommentDTO {
  id: string;
  productId: string;
  parentId?: string | null;
  userId: string;
  userName: string;
  userAvatar?: string | null;
  userRole: string;
  content: string;
  status: string;
  createdAt: string;
  replies?: ProductCommentDTO[];
}
export type SupportTicketDTO = components['schemas']['SupportTicketDTO'] & {
  customer?: Partial<UserDTO>;
  assignedStaff?: { id: string; fullName: string } | null;
  order?: { id: string; orderCode: string; orderStatus?: string; totalAmount?: number } | null;
};
export type ReturnRequestDTO = components['schemas']['ReturnRequestDTO'] & {
  order?: { orderCode: string; totalAmount?: number };
  customer?: { fullName: string; phone?: string | null; email?: string };
};
export type WarrantyRequestDTO = components['schemas']['WarrantyRequestDTO'] & {
  orderItem?: {
    productName: string;
    sku?: string | null;
    order?: { orderCode: string; customer?: { fullName: string; phone?: string | null } };
  };
};
export type InventoryTransactionDTO = components['schemas']['InventoryTransactionDTO'];
export type InventoryRequestDTO = components['schemas']['InventoryRequestDTO'] & {
  currentStock?: number;
  reviewedByName?: string | null;
};
export type StoreSettingsDTO = components['schemas']['StoreSettingsDTO'];
export type ActivityLogDTO = components['schemas']['ActivityLogDTO'] & {
  user?: { fullName: string; email: string };
};

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: PaginationMeta;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: Array<{ field?: string; message: string }>;
  };
}
