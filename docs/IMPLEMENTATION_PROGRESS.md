# IMPLEMENTATION PROGRESS – FURNIHOME

## Trạng thái tổng quan
- **Trạng thái:** Đã hoàn tất triển khai toàn bộ mã nguồn **API-First Full-Stack** (`docs/`, `server/`, `client/`) với 29 bảng Prisma Schema (27 bảng ERD gốc + `inventory_requests` + `store_settings`), Backend Modular Monolith (`/api/v1`), và Frontend 3 phân hệ (`Customer`, `Staff`, `Admin`).
- **Kiểm tra đã chạy & đạt 100%:**
  - `npx prisma validate` & `npx prisma generate` (Prisma Client v6.19.3) — **PASS**
  - `npm run gen:types` (`openapi-typescript ../docs/openapi.yaml`) — **PASS**
  - Backend TypeScript check & Build (`npm run typecheck && npm run build`) — **PASS (0 errors)**
  - Frontend TypeScript check & Vite production build (`npm run typecheck && npm run build`) — **PASS (2176 modules built)**
  - Backend Unit & API RBAC/Validation Suite (`npm test` – Vitest + Supertest) — **PASS (8/8 tests)**
- **Trạng thái Database & Runtime:** Đã tạo dự án **Neon PostgreSQL** (`divine-haze-06274475`, region `aws-ap-southeast-1`, Postgres 16), push thành công đủ 29 bảng (`npx prisma db push`), nạp dữ liệu mẫu (`npx prisma db seed`) và đang chạy đồng thời Backend (`http://localhost:5000/api/v1`) + Frontend (`http://localhost:5173`).

---

## 1. Tài liệu & Hợp đồng API đã tạo
- `furnihome/PROJECT_AUDIT.md` — Kiểm kê môi trường, 4 tài liệu đặc tả, 23 ảnh UX/UI, phạm vi bảng & module.
- `furnihome/UI_UX_ANALYSIS.md` — Tổng hợp thiết kế Scandinavian Minimalist (Customer), Operational SaaS (Staff), Modern Dark-Sidebar SaaS (Admin).
- `furnihome/docs/openapi.yaml` — OpenAPI 3.0.3 Single Source of Truth cho toàn bộ `/api/v1`.
- `furnihome/docs/API_CONTRACT.md` — Quy ước response, enum, JWT + HttpOnly Cookie refresh, endpoint tables.
- `furnihome/docker-compose.yml` & `furnihome/README.md` & `furnihome/.gitignore`.

## 2. Backend (`furnihome/server/`)
- **Database (`prisma/schema.prisma`, `prisma/seed.ts`):**
  - Đầy đủ 27 bảng ERD gốc (`roles`, `users`, `employees`, `addresses`, `categories`, `brands`, `styles`, `products`, `product_variants`, `product_images`, `product_styles`, `carts`, `cart_items`, `wishlists`, `wishlist_items`, `orders`, `order_items`, `payments`, `order_status_history`, `inventory_transactions`, `coupons`, `coupon_usages`, `reviews`, `support_tickets`, `return_requests`, `warranty_requests`, `activity_logs`) + `inventory_requests` + `store_settings`.
  - Seed mẫu: 3 vai trò, 3 tài khoản demo (`admin@furnihome.vn`, `staff@furnihome.vn`, `customer@furnihome.vn` / `Password123!`), danh mục 2 cấp theo không gian & loại sản phẩm, 3 thương hiệu, 4 phong cách, 12 sản phẩm nội thất đa biến thể, mã giảm giá (`FURNI10`, `WELCOME500K`), đơn hàng mẫu, đánh giá và ticket hỗ trợ.
- **Core & Middlewares (`src/`):**
  - `config/env.ts`, `config/database.ts`, `config/swagger.ts`
  - `constants/enums.ts` (State machine `ORDER_STATUS_TRANSITIONS`)
  - `utils/ApiError.ts`, `utils/ApiResponse.ts` (`serializeData` xử lý `BigInt` & `Decimal`), `utils/jwt.ts`, `utils/password.ts`, `utils/activityLogger.ts`
  - `middlewares/`: `auth.middleware.ts`, `role.middleware.ts`, `validate.middleware.ts`, `error.middleware.ts`, `upload.middleware.ts`
- **Modules (`/api/v1`):**
  - `auth/`, `users/`, `catalog/`, `products/`, `carts/`, `wishlists/`, `coupons/`, `orders/` (transaction trừ/hoàn tồn kho + snapshot), `payments/` (Mock Payment Gateway), `inventory/`, `reviews/`, `support/` (tickets, returns, warranties, uploads), `staff/`, `admin/` (dashboard, reports, users, employees, settings, activity logs).
- **Tests (`tests/api.test.ts`):** 8/8 test passed.

## 3. Frontend (`furnihome/client/`)
- **API Client & Types (`src/lib/api/` & `src/features/api/index.ts`):**
  - Tự động sinh types từ `openapi.yaml` vào `src/lib/api/types/schema.d.ts`.
  - Axios interceptor hàng đợi tự động refresh token khi gặp `401`.
  - TanStack Query cho toàn bộ fetching & mutations.
- **Design System & Layouts (`src/components/`):**
  - Bảng màu Scandinavian (`ivory #F7F4EF`, `beige #E8DED0`, `wood #B69A7B`, `brown #76624F`, `olive #333A32`), font `Playfair Display` + `Be Vietnam Pro`.
  - `CustomerLayout`, `StaffLayout`, `AdminLayout`, `ProductCard`, `Modal`, `ConfirmDialog`, `StatusBadge`, `Pagination`, `EmptyState`, `ErrorState`, Skeleton loaders.
- **Màn hình đã hoàn thiện & kết nối API:**
  - **Customer:** `HomePage`, `ProductsPage` (lọc không gian/danh mục, giá, chất liệu, màu sắc, phong cách, kích thước tối đa D×R×C), `ProductDetailPage` (biến thể swatch, **Kiểm tra kích thước phòng**, tabs thông số, đánh giá, sản phẩm đồng bộ không gian), `ComparePage` (tối đa 3 sản phẩm + highlight khác biệt), `WishlistPage`, `CartPage`, `CheckoutPage` (3 bước + Coupon + COD/Mock Payment Gateway), `LoginPage`, `RegisterPage`, `ProfilePage`, `OrderDetailPage` (5-step Timeline + hủy đơn + đánh giá + đổi trả/bảo hành).
  - **Staff:** `StaffDashboardPage`, `StaffOrdersPage`, `StaffOrderDetailPage`, `StaffInventoryPage` (+ đề xuất nhập kho), `StaffSupportPage` (3 cột), `StaffReturnsPage`.
  - **Admin:** `AdminDashboardPage` (KPI + Recharts Area/Pie), `AdminProductsPage` (form đa biến thể + upload ảnh), `AdminCategoriesPage`, `AdminBrandsStylesPage`, `AdminOrdersPage`, `AdminInventoryPage` (tồn kho + sổ cái + duyệt đề xuất Staff), `AdminCouponsPage`, `AdminReviewsPage`, `AdminReturnsWarrantiesPage`, `AdminUsersPage`, `AdminEmployeesPage`, `AdminReportsPage` (Recharts BarChart), `AdminSettingsPage`, `AdminActivityLogsPage`.

---

## 4. Hướng dẫn khởi chạy & nạp dữ liệu PostgreSQL
1. **Bật Docker Desktop** (hoặc chuẩn bị sẵn PostgreSQL/Neon `DATABASE_URL` trong `server/.env`), sau đó chạy tại thư mục `furnihome/`:
   ```bash
   docker compose up -d
   ```
2. **Tạo bảng và nạp dữ liệu mẫu:**
   ```bash
   cd server
   npx prisma migrate dev --name init
   npx prisma db seed
   npm run dev
   ```
3. **Khởi chạy Frontend ở terminal thứ 2:**
   ```bash
   cd client
   npm run dev
   ```
4. **Truy cập:**
   - Website: `http://localhost:5173`
   - Swagger API Docs: `http://localhost:5000/api-docs`
