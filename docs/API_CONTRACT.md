# API CONTRACT – FURNIHOME (`/api/v1`)

> **Single Source of Truth:** [openapi.yaml](./openapi.yaml)  
> **Swagger UI (khi chạy backend):** `http://localhost:5000/api-docs`

---

## 1. Quy ước thống nhất (Backend ↔ Frontend ↔ PostgreSQL)

| Quy ước | Chuẩn áp dụng |
| :--- | :--- |
| **Base URL** | `/api/v1` (cấu hình qua `VITE_API_BASE_URL`) |
| **ID** | PostgreSQL `BIGINT` serialize thành `string` trên JSON để không mất độ chính xác |
| **Tiền tệ** | VND (`NUMERIC(15,2)` trong DB → `number` trên JSON, hiển thị `12.500.000 ₫`) |
| **Kích thước** | Centimet (`cm`), thứ tự chuẩn `widthCm × depthCm × heightCm` |
| **Thời gian** | ISO 8601 (`TIMESTAMPTZ`) |
| **Phân trang** | Query `?page=1&limit=12`, trả về `meta: { page, limit, total, totalPages }` |
| **Upload ảnh** | `multipart/form-data`, field `image`, giới hạn 5MB (`jpg/png/webp`) |

### Cấu trúc Response thống nhất
**Thành công:**
```json
{
  "success": true,
  "data": {},
  "meta": { "page": 1, "limit": 12, "total": 24, "totalPages": 2 }
}
```
**Thất bại:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Dữ liệu không hợp lệ",
    "details": [{ "field": "email", "message": "Email không đúng định dạng" }]
  }
}
```

### Quy ước Enum tập trung
- **Role:** `CUSTOMER`, `STAFF`, `ADMIN`
- **OrderStatus (State Machine):** `PENDING` → `CONFIRMED` → `PROCESSING` → `SHIPPING` → `COMPLETED` (hoặc `CANCELLED` từ `PENDING`/`CONFIRMED`/`PROCESSING`)
- **PaymentMethod:** `COD`, `MOCK_ONLINE`
- **PaymentStatus:** `UNPAID`, `PENDING`, `PAID`, `FAILED`, `REFUNDED`
- **InventoryTxType:** `IMPORT`, `EXPORT`, `ADJUSTMENT`, `RETURN`
- **ReturnStatus:** `PENDING`, `REVIEWING`, `APPROVED`, `REJECTED`, `COMPLETED`
- **WarrantyStatus:** `PENDING`, `IN_PROGRESS`, `RESOLVED`, `REJECTED`

---

## 2. Cơ chế Authentication & Authorization
1. `POST /auth/login` và `POST /auth/register` trả về `accessToken` (JWT ngắn hạn, gửi trong `Authorization: Bearer <token>`) và đặt `refreshToken` trong **HttpOnly Cookie** (`SameSite=Lax`, `Path=/api/v1/auth`).
2. Khi API trả về `401`, Axios interceptor tự động hàng đợi gọi `POST /auth/refresh` một lần duy nhất cho mọi request đồng thời bị hết hạn token.
3. Mọi route được bảo vệ đều chạy `authenticate` + `authorize(...roles)` tại Backend.

---

## 3. Danh mục Endpoints theo Phân hệ

### A. Auth (`/api/v1/auth`)
- `POST /auth/register` · `POST /auth/login` · `POST /auth/logout` · `POST /auth/refresh` · `GET /auth/me` · `POST /auth/forgot-password` · `POST /auth/reset-password`

### B. Public & Customer (`/api/v1`)
- `GET /settings` · `GET /categories` · `GET /brands` · `GET /styles`
- `GET /products` (tìm kiếm + lọc không gian/danh mục, giá, chất liệu, màu sắc, phong cách, kích thước tối đa D×R×C, sắp xếp, phân trang)
- `GET /products/filters` · `GET /products/compare?ids=1,2,3` · `GET /products/:slugOrId` · `GET /products/:id/variants` · `GET /products/:id/reviews`
- `GET/DELETE /cart` · `POST/PATCH/DELETE /cart/items`
- `GET/POST /wishlist` · `DELETE /wishlist/:productId`
- `POST /coupons/validate`
- `POST /orders` (Transaction trừ kho + snapshot) · `GET /orders` · `GET /orders/:id` · `POST /orders/:id/cancel` (hoàn tồn kho)
- `POST /payments/mock-confirm`
- `POST /reviews` (chỉ áp dụng cho `order_item_id` thuộc đơn `COMPLETED`)
- `GET/PATCH /users/me` · `GET/POST/PATCH/DELETE /addresses`
- `GET/POST /support-tickets` · `GET/POST /returns` · `GET/POST /warranties` · `POST /uploads`

### C. Staff (`/api/v1/staff`) — Yêu cầu role `STAFF` hoặc `ADMIN`
- `GET /staff/dashboard`
- `GET /staff/orders` · `GET /staff/orders/:id` · `PATCH /staff/orders/:id/status` · `POST /staff/orders/:id/notes`
- `GET /staff/inventory` · `GET /staff/inventory/low-stock` · `GET/POST /staff/inventory-requests`
- `GET/PATCH /staff/support-tickets`
- `GET /staff/returns` · `POST /staff/returns/:id/review`

### D. Admin (`/api/v1/admin`) — Yêu cầu role `ADMIN`
- `GET /admin/dashboard` · `GET /admin/reports`
- `GET/POST/PUT/DELETE /admin/products` · `CRUD /admin/categories` · `CRUD /admin/brands` · `CRUD /admin/styles`
- `GET /admin/orders` · `PATCH /admin/orders/:id/status`
- `GET /admin/inventory` · `GET/POST /admin/inventory/transactions` · `PATCH /admin/inventory-requests/:id`
- `CRUD /admin/coupons`
- `GET /admin/reviews` · `PATCH /admin/reviews/:id/status`
- `GET /admin/returns` · `PATCH /admin/returns/:id` · `GET /admin/warranties` · `PATCH /admin/warranties/:id`
- `GET /admin/users` · `PATCH /admin/users/:id/status` · `GET/POST/PUT /admin/employees`
- `GET/PUT /admin/settings` · `GET /admin/activity-logs`
