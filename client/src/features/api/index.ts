import { apiClient } from '@/lib/api/axios';
import { ENDPOINTS } from '@/lib/api/endpoints';
import type {
  ActivityLogDTO,
  AddressDTO,
  ApiSuccessResponse,
  AuthTokensResponse,
  BrandDTO,
  CartDTO,
  CategoryDTO,
  CouponDTO,
  InventoryRequestDTO,
  InventoryTransactionDTO,
  OrderDTO,
  ProductCommentDTO,
  ProductDTO,
  ReturnRequestDTO,
  ReviewDTO,
  StoreSettingsDTO,
  StyleDTO,
  SupportTicketDTO,
  UserDTO,
  WarrantyRequestDTO,
} from '@/lib/api/types';

export const authApi = {
  login: (body: { email: string; password: string }) =>
    apiClient.post<ApiSuccessResponse<AuthTokensResponse>>(ENDPOINTS.AUTH.LOGIN, body).then((r) => r.data.data),
  register: (body: { fullName: string; email: string; password: string; phone?: string }) =>
    apiClient.post<ApiSuccessResponse<AuthTokensResponse>>(ENDPOINTS.AUTH.REGISTER, body).then((r) => r.data.data),
  logout: () => apiClient.post(ENDPOINTS.AUTH.LOGOUT).then((r) => r.data),
  refresh: () =>
    apiClient.post<ApiSuccessResponse<AuthTokensResponse>>(ENDPOINTS.AUTH.REFRESH).then((r) => r.data.data),
  me: () =>
    apiClient.get<ApiSuccessResponse<UserDTO>>(ENDPOINTS.AUTH.ME).then((r) => r.data.data),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    apiClient.patch(ENDPOINTS.AUTH.CHANGE_PASSWORD, body).then((r) => r.data),
};

export const catalogApi = {
  getSettings: () =>
    apiClient.get<ApiSuccessResponse<StoreSettingsDTO>>(ENDPOINTS.PUBLIC.SETTINGS).then((r) => r.data.data),
  getCategories: () =>
    apiClient
      .get<ApiSuccessResponse<{ tree: CategoryDTO[]; flat: CategoryDTO[] }>>(ENDPOINTS.PUBLIC.CATEGORIES)
      .then((r) => r.data.data),
  getBrands: () =>
    apiClient.get<ApiSuccessResponse<BrandDTO[]>>(ENDPOINTS.PUBLIC.BRANDS).then((r) => r.data.data),
  getStyles: () =>
    apiClient.get<ApiSuccessResponse<StyleDTO[]>>(ENDPOINTS.PUBLIC.STYLES).then((r) => r.data.data),
};

export const productsApi = {
  list: (params: Record<string, string | number | boolean | undefined>) =>
    apiClient
      .get<ApiSuccessResponse<ProductDTO[]>>(ENDPOINTS.PUBLIC.PRODUCTS, { params })
      .then((r) => ({ items: r.data.data, meta: r.data.meta! })),
  getFilters: () =>
    apiClient
      .get<
        ApiSuccessResponse<{
          materials: string[];
          colors: Array<{ name: string; hex: string | null }>;
          priceBounds: { min: number; max: number };
        }>
      >(ENDPOINTS.PUBLIC.PRODUCT_FILTERS)
      .then((r) => r.data.data),
  compare: (ids: string[]) =>
    apiClient
      .get<ApiSuccessResponse<ProductDTO[]>>(ENDPOINTS.PUBLIC.PRODUCT_COMPARE, {
        params: { ids: ids.join(',') },
      })
      .then((r) => r.data.data),
  detail: (slugOrId: string) =>
    apiClient.get<ApiSuccessResponse<ProductDTO>>(`${ENDPOINTS.PUBLIC.PRODUCTS}/${slugOrId}`).then((r) => r.data.data),
  getReviews: (
    productId: string,
    params?: { star?: number; hasImage?: boolean; sort?: 'newest' | 'highest' | 'lowest'; page?: number; limit?: number }
  ) =>
    apiClient
      .get<
        ApiSuccessResponse<{
          avgRating: number;
          total: number;
          distribution: Array<{ star: number; count: number }>;
          items: ReviewDTO[];
        }>
      >(`${ENDPOINTS.PUBLIC.PRODUCTS}/${productId}/reviews`, { params })
      .then((r) => ({ ...r.data.data, meta: r.data.meta })),
  getComments: (productId: string, params?: { page?: number; limit?: number }) =>
    apiClient
      .get<ApiSuccessResponse<ProductCommentDTO[]>>(
        `${ENDPOINTS.PUBLIC.PRODUCTS}/${productId}/comments`,
        { params }
      )
      .then((r) => ({ items: r.data.data, meta: r.data.meta })),
  postComment: (productId: string, body: { content: string; parentId?: string | null }) =>
    apiClient
      .post<ApiSuccessResponse<ProductCommentDTO>>(
        `${ENDPOINTS.PUBLIC.PRODUCTS}/${productId}/comments`,
        body
      )
      .then((r) => r.data.data),
  deleteComment: (commentId: string) =>
    apiClient.delete(`/comments/${commentId}`).then((r) => r.data),
};

export const cartApi = {
  get: () => apiClient.get<ApiSuccessResponse<CartDTO>>(ENDPOINTS.CUSTOMER.CART).then((r) => r.data.data),
  addItem: (variantId: string, quantity: number) =>
    apiClient
      .post<ApiSuccessResponse<CartDTO>>(ENDPOINTS.CUSTOMER.CART_ITEMS, { variantId, quantity })
      .then((r) => r.data.data),
  updateItem: (id: string, quantity: number) =>
    apiClient
      .patch<ApiSuccessResponse<CartDTO>>(`${ENDPOINTS.CUSTOMER.CART_ITEMS}/${id}`, { quantity })
      .then((r) => r.data.data),
  removeItem: (id: string) =>
    apiClient
      .delete<ApiSuccessResponse<CartDTO>>(`${ENDPOINTS.CUSTOMER.CART_ITEMS}/${id}`)
      .then((r) => r.data.data),
};

export const wishlistApi = {
  get: () =>
    apiClient
      .get<ApiSuccessResponse<Array<{ id: string; productId: string; product: ProductDTO & { minPrice: number; totalStock: number } }>>>(
        ENDPOINTS.CUSTOMER.WISHLIST
      )
      .then((r) => r.data.data),
  add: (productId: string) =>
    apiClient.post(ENDPOINTS.CUSTOMER.WISHLIST, { productId }).then((r) => r.data.data),
  remove: (productId: string) =>
    apiClient.delete(`${ENDPOINTS.CUSTOMER.WISHLIST}/${productId}`).then((r) => r.data.data),
};

export const customerOrdersApi = {
  validateCoupon: (code: string, subtotal: number) =>
    apiClient
      .post<ApiSuccessResponse<{ coupon: CouponDTO; discountAmount: number }>>(
        ENDPOINTS.CUSTOMER.COUPONS_VALIDATE,
        { code, subtotal }
      )
      .then((r) => r.data.data),
  create: (body: {
    addressId?: string | null;
    shippingRecipient: string;
    shippingPhone: string;
    shippingAddress: string;
    paymentMethod: 'COD' | 'VNPAY' | 'MOMO_QR' | 'MOCK_ONLINE';
    couponCode?: string | null;
    shippingFee?: number;
    note?: string | null;
    cartItemIds?: string[];
  }) =>
    apiClient.post<ApiSuccessResponse<OrderDTO>>(ENDPOINTS.CUSTOMER.ORDERS, body).then((r) => r.data.data),
  createVNPayUrl: (orderId: string) =>
    apiClient
      .post<
        ApiSuccessResponse<{
          paymentUrl: string;
          vnpTxnRef: string;
          paymentId: string;
          orderId: string;
          orderCode: string;
        }>
      >(ENDPOINTS.CUSTOMER.PAYMENTS_VNPAY_CREATE, { orderId })
      .then((r) => r.data.data),
  verifyVNPayReturn: (search: string) =>
    apiClient
      .get<
        ApiSuccessResponse<{
          isValid: boolean;
          isSuccess: boolean;
          status?: string;
          orderId?: string;
          orderCode?: string;
          amount?: number;
          vnpTxnRef?: string;
          vnpTransactionNo?: string;
          vnpBankCode?: string;
          responseCode?: string;
          message: string;
        }>
      >(`${ENDPOINTS.CUSTOMER.PAYMENTS_VNPAY_RETURN}${search}`)
      .then((r) => r.data.data),
  confirmMoMoSent: (orderId: string, transferNote?: string) =>
    apiClient
      .post<ApiSuccessResponse<{ order: OrderDTO }>>(ENDPOINTS.CUSTOMER.PAYMENTS_MOMO_CONFIRM, {
        orderId,
        transferNote,
      })
      .then((r) => r.data.data),
  mockPay: (orderId: string, simulateSuccess = true) =>
    apiClient
      .post<ApiSuccessResponse<{ order: OrderDTO }>>(ENDPOINTS.CUSTOMER.PAYMENTS_MOCK, {
        orderId,
        simulateSuccess,
      })
      .then((r) => r.data.data),
  list: (status?: string) =>
    apiClient
      .get<ApiSuccessResponse<OrderDTO[]>>(ENDPOINTS.CUSTOMER.ORDERS, { params: { status } })
      .then((r) => r.data.data),
  detail: (id: string) =>
    apiClient.get<ApiSuccessResponse<OrderDTO>>(`${ENDPOINTS.CUSTOMER.ORDERS}/${id}`).then((r) => r.data.data),
  cancel: (id: string, reason?: string) =>
    apiClient
      .post<ApiSuccessResponse<OrderDTO>>(`${ENDPOINTS.CUSTOMER.ORDERS}/${id}/cancel`, { reason })
      .then((r) => r.data.data),
  submitReview: (body: { productId: string; orderItemId: string; rating: number; comment?: string; imageUrl?: string }) =>
    apiClient.post(ENDPOINTS.CUSTOMER.REVIEWS, body).then((r) => r.data.data),
  uploadImage: (file: File) => {
    const fd = new FormData();
    fd.append('image', file);
    return apiClient
      .post<ApiSuccessResponse<{ imageUrl: string }>>(ENDPOINTS.CUSTOMER.UPLOADS, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data.data);
  },
};

export const customerAccountApi = {
  updateProfile: (body: { fullName?: string; phone?: string }) =>
    apiClient.patch<ApiSuccessResponse<UserDTO>>(ENDPOINTS.CUSTOMER.PROFILE, body).then((r) => r.data.data),
  listAddresses: () =>
    apiClient.get<ApiSuccessResponse<AddressDTO[]>>(ENDPOINTS.CUSTOMER.ADDRESSES).then((r) => r.data.data),
  createAddress: (body: Omit<AddressDTO, 'id'>) =>
    apiClient.post<ApiSuccessResponse<AddressDTO>>(ENDPOINTS.CUSTOMER.ADDRESSES, body).then((r) => r.data.data),
  updateAddress: (id: string, body: Partial<AddressDTO>) =>
    apiClient
      .patch<ApiSuccessResponse<AddressDTO>>(`${ENDPOINTS.CUSTOMER.ADDRESSES}/${id}`, body)
      .then((r) => r.data.data),
  deleteAddress: (id: string) =>
    apiClient.delete(`${ENDPOINTS.CUSTOMER.ADDRESSES}/${id}`).then((r) => r.data),
  listTickets: () =>
    apiClient
      .get<ApiSuccessResponse<SupportTicketDTO[]>>(ENDPOINTS.CUSTOMER.SUPPORT_TICKETS)
      .then((r) => r.data.data),
  createTicket: (body: { orderId?: string | null; category: string; subject: string; message: string }) =>
    apiClient
      .post<ApiSuccessResponse<SupportTicketDTO>>(ENDPOINTS.CUSTOMER.SUPPORT_TICKETS, body)
      .then((r) => r.data.data),
  listReturns: () =>
    apiClient.get<ApiSuccessResponse<ReturnRequestDTO[]>>(ENDPOINTS.CUSTOMER.RETURNS).then((r) => r.data.data),
  createReturn: (body: { orderId: string; reason: string; evidenceImage?: string }) =>
    apiClient.post<ApiSuccessResponse<ReturnRequestDTO>>(ENDPOINTS.CUSTOMER.RETURNS, body).then((r) => r.data.data),
  listWarranties: () =>
    apiClient
      .get<ApiSuccessResponse<WarrantyRequestDTO[]>>(ENDPOINTS.CUSTOMER.WARRANTIES)
      .then((r) => r.data.data),
  createWarranty: (body: { orderItemId: string; reason: string }) =>
    apiClient
      .post<ApiSuccessResponse<WarrantyRequestDTO>>(ENDPOINTS.CUSTOMER.WARRANTIES, body)
      .then((r) => r.data.data),
};

export const staffApi = {
  getDashboard: () =>
    apiClient
      .get<
        ApiSuccessResponse<{
          kpis: {
            pendingOrders: number;
            confirmedOrders: number;
            processingOrders: number;
            shippingOrders: number;
            openTickets: number;
            pendingReturns: number;
            lowStockVariants: number;
          };
          recentOrders: OrderDTO[];
        }>
      >(ENDPOINTS.STAFF.DASHBOARD)
      .then((r) => r.data.data),
  listOrders: (params: Record<string, string | number | undefined>) =>
    apiClient
      .get<ApiSuccessResponse<OrderDTO[]>>(ENDPOINTS.STAFF.ORDERS, { params })
      .then((r) => ({ items: r.data.data, meta: r.data.meta! })),
  getOrder: (id: string) =>
    apiClient.get<ApiSuccessResponse<OrderDTO>>(`${ENDPOINTS.STAFF.ORDERS}/${id}`).then((r) => r.data.data),
  updateOrderStatus: (id: string, status: string, note?: string) =>
    apiClient
      .patch<ApiSuccessResponse<OrderDTO>>(`${ENDPOINTS.STAFF.ORDERS}/${id}/status`, { status, note })
      .then((r) => r.data.data),
  addOrderNote: (id: string, internalNote: string) =>
    apiClient.post(`${ENDPOINTS.STAFF.ORDERS}/${id}/notes`, { internalNote }).then((r) => r.data.data),
  verifyOrderPayment: (id: string, approved: boolean, note?: string) =>
    apiClient
      .patch<ApiSuccessResponse<OrderDTO>>(`${ENDPOINTS.STAFF.ORDERS}/${id}/verify-payment`, {
        approved,
        note,
      })
      .then((r) => r.data.data),
  listInventory: (params?: { search?: string; lowStockOnly?: boolean }) =>
    apiClient
      .get<
        ApiSuccessResponse<
          Array<{
            id: string;
            productName: string;
            categoryName: string;
            imageUrl: string | null;
            sku: string;
            color: string | null;
            material: string | null;
            price: number;
            stockQuantity: number;
            minStockLevel: number;
            stockStatus: string;
          }>
        >
      >(ENDPOINTS.STAFF.INVENTORY, { params })
      .then((r) => r.data.data),
  listInventoryRequests: () =>
    apiClient
      .get<ApiSuccessResponse<InventoryRequestDTO[]>>(ENDPOINTS.STAFF.INVENTORY_REQUESTS)
      .then((r) => r.data.data),
  createInventoryRequest: (body: { variantId: string; requestedQty: number; reason?: string }) =>
    apiClient.post(ENDPOINTS.STAFF.INVENTORY_REQUESTS, body).then((r) => r.data.data),
  listTickets: () =>
    apiClient
      .get<ApiSuccessResponse<SupportTicketDTO[]>>(ENDPOINTS.STAFF.SUPPORT_TICKETS)
      .then((r) => r.data.data),
  updateTicket: (id: string, body: { status?: string; staffReply?: string }) =>
    apiClient
      .patch<ApiSuccessResponse<SupportTicketDTO>>(`${ENDPOINTS.STAFF.SUPPORT_TICKETS}/${id}`, body)
      .then((r) => r.data.data),
  listReturns: () =>
    apiClient.get<ApiSuccessResponse<ReturnRequestDTO[]>>(ENDPOINTS.STAFF.RETURNS).then((r) => r.data.data),
  reviewReturn: (id: string, resolutionNote: string) =>
    apiClient.post(`${ENDPOINTS.STAFF.RETURNS}/${id}/review`, { resolutionNote }).then((r) => r.data.data),
};

export const adminApi = {
  getDashboard: () =>
    apiClient
      .get<
        ApiSuccessResponse<{
          kpis: {
            totalRevenue: number;
            totalOrders: number;
            pendingOrders: number;
            completedOrdersCount: number;
            totalProducts: number;
            totalCustomers: number;
            lowStockCount: number;
            outOfStockCount: number;
          };
          revenueChart: Array<{ month: string; revenue: number }>;
          orderStatusChart: Array<{ status: string; count: number }>;
          topSellingProducts: Array<{ productName: string; totalSold: number; revenue: number }>;
          recentOrders: OrderDTO[];
        }>
      >(ENDPOINTS.ADMIN.DASHBOARD)
      .then((r) => r.data.data),
  getReports: () =>
    apiClient
      .get<
        ApiSuccessResponse<{
          revenueByCategory: Array<{ category: string; revenue: number }>;
          topCustomers: Array<{
            id: string;
            fullName: string;
            email: string;
            orderCount: number;
            totalSpent: number;
          }>;
          summary: { totalOrders: number; completedOrders: number; cancelledOrders: number };
        }>
      >(ENDPOINTS.ADMIN.REPORTS)
      .then((r) => r.data.data),
  listProducts: (params: Record<string, string | number | undefined>) =>
    apiClient
      .get<ApiSuccessResponse<ProductDTO[]>>(ENDPOINTS.ADMIN.PRODUCTS, { params })
      .then((r) => ({ items: r.data.data, meta: r.data.meta! })),
  createProduct: (body: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.ADMIN.PRODUCTS, body).then((r) => r.data.data),
  updateProduct: (id: string, body: Record<string, unknown>) =>
    apiClient.put(`${ENDPOINTS.ADMIN.PRODUCTS}/${id}`, body).then((r) => r.data.data),
  deleteProduct: (id: string) =>
    apiClient.delete(`${ENDPOINTS.ADMIN.PRODUCTS}/${id}`).then((r) => r.data.data),
  listCategories: () =>
    apiClient
      .get<ApiSuccessResponse<{ tree: CategoryDTO[]; flat: CategoryDTO[] }>>(ENDPOINTS.ADMIN.CATEGORIES)
      .then((r) => r.data.data),
  createCategory: (body: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.ADMIN.CATEGORIES, body).then((r) => r.data.data),
  updateCategory: (id: string, body: Record<string, unknown>) =>
    apiClient.put(`${ENDPOINTS.ADMIN.CATEGORIES}/${id}`, body).then((r) => r.data.data),
  deleteCategory: (id: string) =>
    apiClient.delete(`${ENDPOINTS.ADMIN.CATEGORIES}/${id}`).then((r) => r.data.data),
  listBrands: () =>
    apiClient.get<ApiSuccessResponse<BrandDTO[]>>(ENDPOINTS.ADMIN.BRANDS).then((r) => r.data.data),
  createBrand: (body: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.ADMIN.BRANDS, body).then((r) => r.data.data),
  deleteBrand: (id: string) =>
    apiClient.delete(`${ENDPOINTS.ADMIN.BRANDS}/${id}`).then((r) => r.data.data),
  listStyles: () =>
    apiClient.get<ApiSuccessResponse<StyleDTO[]>>(ENDPOINTS.ADMIN.STYLES).then((r) => r.data.data),
  createStyle: (body: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.ADMIN.STYLES, body).then((r) => r.data.data),
  deleteStyle: (id: string) =>
    apiClient.delete(`${ENDPOINTS.ADMIN.STYLES}/${id}`).then((r) => r.data.data),
  listOrders: (params: Record<string, string | number | undefined>) =>
    apiClient
      .get<ApiSuccessResponse<OrderDTO[]>>(ENDPOINTS.ADMIN.ORDERS, { params })
      .then((r) => ({ items: r.data.data, meta: r.data.meta! })),
  updateOrderStatus: (id: string, status: string, note?: string) =>
    apiClient.patch(`${ENDPOINTS.ADMIN.ORDERS}/${id}/status`, { status, note }).then((r) => r.data.data),
  listInventory: () =>
    apiClient.get<ApiSuccessResponse<Array<{
      id: string;
      productName: string;
      categoryName: string;
      sku: string;
      color: string | null;
      material: string | null;
      price: number;
      stockQuantity: number;
      minStockLevel: number;
      stockStatus: string;
    }>>>(ENDPOINTS.ADMIN.INVENTORY).then((r) => r.data.data),
  listInventoryTx: () =>
    apiClient
      .get<ApiSuccessResponse<InventoryTransactionDTO[]>>(ENDPOINTS.ADMIN.INVENTORY_TX)
      .then((r) => r.data.data),
  createInventoryTx: (body: { variantId: string; transactionType: string; quantity: number; reason: string }) =>
    apiClient.post(ENDPOINTS.ADMIN.INVENTORY_TX, body).then((r) => r.data.data),
  listInventoryRequests: () =>
    apiClient
      .get<ApiSuccessResponse<InventoryRequestDTO[]>>(ENDPOINTS.ADMIN.INVENTORY_REQUESTS)
      .then((r) => r.data.data),
  reviewInventoryRequest: (id: string, status: 'APPROVED' | 'REJECTED', adminNote?: string) =>
    apiClient
      .patch(`${ENDPOINTS.ADMIN.INVENTORY_REQUESTS}/${id}`, { status, adminNote })
      .then((r) => r.data.data),
  listCoupons: () =>
    apiClient.get<ApiSuccessResponse<CouponDTO[]>>(ENDPOINTS.ADMIN.COUPONS).then((r) => r.data.data),
  createCoupon: (body: Record<string, unknown>) =>
    apiClient.post(ENDPOINTS.ADMIN.COUPONS, body).then((r) => r.data.data),
  updateCoupon: (id: string, body: Record<string, unknown>) =>
    apiClient.put(`${ENDPOINTS.ADMIN.COUPONS}/${id}`, body).then((r) => r.data.data),
  deleteCoupon: (id: string) =>
    apiClient.delete(`${ENDPOINTS.ADMIN.COUPONS}/${id}`).then((r) => r.data.data),
  listReviews: (status?: string) =>
    apiClient
      .get<
        ApiSuccessResponse<
          Array<ReviewDTO & { user?: { fullName: string; email: string }; product?: { name: string; slug: string } }>
        >
      >(ENDPOINTS.ADMIN.REVIEWS, { params: status && status !== 'ALL' ? { status } : undefined })
      .then((r) => r.data.data),
  moderateReview: (id: string, status: 'VISIBLE' | 'HIDDEN' | 'FLAGGED') =>
    apiClient.patch(`${ENDPOINTS.ADMIN.REVIEWS}/${id}/status`, { status }).then((r) => r.data.data),
  replyReview: (id: string, reply: string) =>
    apiClient.post(`${ENDPOINTS.ADMIN.REVIEWS}/${id}/reply`, { reply }).then((r) => r.data.data),
  listAdminComments: (status?: string) =>
    apiClient
      .get<
        ApiSuccessResponse<
          Array<{
            id: string;
            productId: string;
            parentId: string | null;
            parentContent: string | null;
            userId: string;
            userName: string;
            userEmail: string;
            userRole: string;
            productName: string;
            productSlug: string;
            content: string;
            status: string;
            createdAt: string;
          }>
        >
      >(`${ENDPOINTS.ADMIN.REVIEWS}/comments`, {
        params: status && status !== 'ALL' ? { status } : undefined,
      })
      .then((r) => r.data.data),
  moderateComment: (id: string, status: 'VISIBLE' | 'HIDDEN' | 'FLAGGED') =>
    apiClient
      .patch(`${ENDPOINTS.ADMIN.REVIEWS}/comments/${id}/status`, { status })
      .then((r) => r.data.data),
  listReturns: () =>
    apiClient.get<ApiSuccessResponse<ReturnRequestDTO[]>>(ENDPOINTS.ADMIN.RETURNS).then((r) => r.data.data),
  updateReturn: (id: string, status: string, resolutionNote?: string) =>
    apiClient.patch(`${ENDPOINTS.ADMIN.RETURNS}/${id}`, { status, resolutionNote }).then((r) => r.data.data),
  listWarranties: () =>
    apiClient.get<ApiSuccessResponse<WarrantyRequestDTO[]>>(ENDPOINTS.ADMIN.WARRANTIES).then((r) => r.data.data),
  updateWarranty: (id: string, status: string, resolutionNote?: string) =>
    apiClient.patch(`${ENDPOINTS.ADMIN.WARRANTIES}/${id}`, { status, resolutionNote }).then((r) => r.data.data),
  listUsers: () =>
    apiClient
      .get<ApiSuccessResponse<Array<UserDTO & { orderCount: number }>>>(ENDPOINTS.ADMIN.USERS)
      .then((r) => r.data.data),
  toggleUserStatus: (id: string, status: 'ACTIVE' | 'LOCKED') =>
    apiClient.patch(`${ENDPOINTS.ADMIN.USERS}/${id}/status`, { status }).then((r) => r.data.data),
  listEmployees: () =>
    apiClient
      .get<
        ApiSuccessResponse<
          Array<{
            id: string;
            employeeCode: string;
            position: string | null;
            hireDate: string | null;
            status: string;
            user: { id: string; fullName: string; email: string; phone: string | null; status: string };
          }>
        >
      >(ENDPOINTS.ADMIN.EMPLOYEES)
      .then((r) => r.data.data),
  createEmployee: (body: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    employeeCode: string;
    position: string;
  }) => apiClient.post(ENDPOINTS.ADMIN.EMPLOYEES, body).then((r) => r.data.data),
  getSettings: () =>
    apiClient.get<ApiSuccessResponse<StoreSettingsDTO>>(ENDPOINTS.ADMIN.SETTINGS).then((r) => r.data.data),
  updateSettings: (body: Partial<StoreSettingsDTO>) =>
    apiClient.put<ApiSuccessResponse<StoreSettingsDTO>>(ENDPOINTS.ADMIN.SETTINGS, body).then((r) => r.data.data),
  listActivityLogs: () =>
    apiClient.get<ApiSuccessResponse<ActivityLogDTO[]>>(ENDPOINTS.ADMIN.ACTIVITY_LOGS).then((r) => r.data.data),
};
