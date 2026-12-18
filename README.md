# FurniHome – Nền tảng Thương mại Điện tử Nội thất

Đóng gói bằng docker và deploy tại đường dẫn :
> **Make Your Space Feel Like Home.**  
> Đồ án xây dựng hệ thống thương mại điện tử chuyên biệt cho ngành nội thất gia đình gồm 3 phân hệ: **Customer Storefront**, **Staff Dashboard**, và **Admin Dashboard**.

## 1. Công nghệ sử dụng
- **Frontend:** React 18, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query, Axios, React Hook Form, Zod, Recharts, Lucide React, Sonner.
- **Backend:** Node.js, Express, TypeScript, Prisma ORM, JWT + HttpOnly Refresh Cookie, bcryptjs, Zod, Multer, Swagger UI (`openapi.yaml`).
- **Database:** PostgreSQL 16 (27 bảng chuẩn ERD + 2 bảng bổ trợ nghiệp vụ).

## 2. Cấu trúc thư mục
- `client/` — Giao diện React (Customer, Staff, Admin).
- `server/` — REST API Modular Monolith (`/api/v1`) & Prisma ORM.
- `docs/` — `openapi.yaml` (Single Source of Truth) & `API_CONTRACT.md`.
- `docker-compose.yml` — Container PostgreSQL 16 phục vụ phát triển & demo.

## 3. Hướng dẫn khởi chạy nhanh

### Bước 1: Khởi động PostgreSQL
```bash
docker compose up -d
```
*(Hoặc trỏ `DATABASE_URL` trong `server/.env` tới PostgreSQL / Neon Database có sẵn).*

### Bước 2: Cài đặt & chạy Backend
```bash
cd server
cp .env.example .env
npm install
npx prisma migrate dev --name init
npx prisma db seed
npm run dev
```
- API Server: `http://localhost:5000/api/v1`
- Swagger Docs: `http://localhost:5000/api-docs`

### Bước 3: Cài đặt & chạy Frontend
```bash
cd client
cp .env.example .env
npm install
npm run gen:types
npm run dev
```
- Web App: `http://localhost:5173`

## 4. Tài khoản Demo (sau khi chạy seed)
| Vai trò | Email | Mật khẩu |
| :--- | :--- | :--- |
| **Admin** | `admin@furnihome.vn` | `Password123!` |
| **Staff** | `staff@furnihome.vn` | `Password123!` |
| **Customer** | `customer@furnihome.vn` | `Password123!` |


---

# PHÂN TÍCH TOÀN DIỆN ĐỒ ÁN & SƯỜN BÁO CÁO TIỂU LUẬN: FURNIHOME

> Xem bản tài liệu riêng đầy đủ tại [BAO_CAO_TIEU_LUAN_OUTLINE.md](./BAO_CAO_TIEU_LUAN_OUTLINE.md).

## ĐẦU RA 1 – TỔNG QUAN ĐỒ ÁN

### 1. Thông tin chung & Bài toán thực tế
- **Tên đề tài:** Xây dựng website kinh doanh đồ nội thất trực tuyến **FurniHome** (*Make Your Space Feel Like Home*).
- **Bài toán thực tế giải quyết:** Khác với hàng tiêu dùng thông thường, khách hàng mua đồ nội thất trực tuyến gặp 4 rào cản lớn: (1) không biết món đồ có hợp với không gian phòng và phong cách nội thất hay không; (2) khó xác định kích thước phủ bì (`Dài × Sâu × Cao`) có đặt vừa diện tích phòng thực tế và còn lối đi hay không; (3) cùng một mẫu sản phẩm nhưng có nhiều phiên bản màu sắc, chất liệu và kích thước với giá và tồn kho hoàn toàn khác nhau; (4) cần so sánh trực quan thông số giữa nhiều mẫu trước khi ra quyết định mua hàng giá trị cao.
- **Mục tiêu đồ án:** Xây dựng nền tảng thương mại điện tử B2C chuyên biệt cho ngành nội thất theo mô hình **API-First**, tách biệt giao diện và phân quyền rõ ràng cho 3 nhóm người dùng (`Customer`, `Staff`, `Admin`) trên cùng một hệ thống dữ liệu PostgreSQL thống nhất.

### 2. Đối tượng sử dụng & Vai trò hệ thống
1. **Khách hàng (`CUSTOMER`):** Khách vãng lai tìm kiếm, lọc theo không gian/kích thước, kiểm tra độ vừa phòng, so sánh sản phẩm; khách hàng đã đăng nhập thực hiện giỏ hàng, lưu yêu thích, đặt hàng, thanh toán COD/mô phỏng, theo dõi trạng thái đơn, đánh giá sản phẩm đã mua và gửi ticket hỗ trợ/đổi trả/bảo hành.
2. **Nhân viên (`STAFF`):** Tiếp nhận và xử lý quy trình đơn hàng hằng ngày (không được sửa giá sản phẩm hoặc xóa dữ liệu), ghi chú nội bộ, tra cứu tồn kho từng biến thể SKU, gửi đề xuất nhập thêm hàng cho Admin, xử lý ticket hỗ trợ khách hàng và kiểm tra ban đầu yêu cầu đổi trả.
3. **Quản trị viên (`ADMIN`):** Quản lý toàn hệ thống gồm Dashboard KPI & báo cáo doanh thu, CRUD sản phẩm đa biến thể và upload hình ảnh, danh mục phân cấp, thương hiệu, phong cách, điều chỉnh nhập/xuất/kiểm kê kho, duyệt đề xuất nhập hàng, mã giảm giá, kiểm duyệt đánh giá, duyệt đổi trả/bảo hành, quản lý khách hàng/nhân viên, cấu hình website và tra cứu nhật ký hoạt động (`activity_logs`).

### 3. Phạm vi & Giới hạn thực tế của sản phẩm
- **Phạm vi đã triển khai:** Toàn bộ luồng thương mại điện tử B2C nội thất từ khám phá → chọn biến thể → giỏ hàng → checkout 3 bước → quản lý đơn hàng theo máy trạng thái → quản lý kho theo giao dịch → hậu mãi và báo cáo thống kê.
- **Giới hạn hiện tại trong mã nguồn:**
  - **Thanh toán trực tuyến:** Triển khai COD và cổng thanh toán mô phỏng (`MOCK_ONLINE` qua `/api/v1/payments/mock-confirm`), chưa kết nối sandbox/merchant thật của VNPay hoặc MoMo.
  - **Upload hình ảnh:** Dùng `multer` lưu tệp cục bộ tại `server/uploads/` (giới hạn 5MB, chỉ nhận JPG/PNG/WEBP); cấu hình Cloudinary mới dừng ở biến môi trường mẫu trong `.env.example`.
  - **Không làm AR/3D và AI gợi ý hành vi:** Đúng định hướng tài liệu thiết kế, thay thế bằng công cụ kiểm tra kích thước phòng và gợi ý sản phẩm đồng bộ theo phong cách/danh mục.
  - **Quên mật khẩu:** Backend có sẵn endpoint `POST /auth/forgot-password` và `POST /auth/reset-password` (trả `demoResetToken` thay vì gửi email SMTP thật), Frontend hiện chưa dựng màn hình giao diện riêng cho 2 bước này.

### 4. Kiến trúc hệ thống & Điểm đặc trưng của đề tài
- **Kiến trúc tổng thể:** **Modular Monolith kết hợp Layered Architecture** theo chuẩn **API-First** (`docs/openapi.yaml` là Single Source of Truth, sinh type sang `client/src/lib/api/types/schema.d.ts`). Backend phân tầng `routes → middlewares (authenticate, authorize, validate) → controller → service → Prisma ORM → PostgreSQL`. Toàn bộ phản hồi đi qua `serializeData` (`server/src/utils/ApiResponse.ts`) để chuyển đổi an toàn `BigInt` → `string` và Prisma `Decimal` → `number`.
- **5 chức năng đặc trưng ngành nội thất:**
  1. Mô hình `Product → Product Variants` quản lý riêng `sku`, `color`, `color_hex`, `material`, `width_cm × depth_cm × height_cm`, giá và tồn kho.
  2. Bộ lọc đa chiều kèm kích thước tối đa (`maxWidth`, `maxDepth`, `maxHeight`) tại `ProductsPage.tsx` ↔ `product.service.ts`.
  3. Công cụ **Kiểm tra kích thước phòng (Room Size Checker)** tại `ProductDetailPage.tsx` đối chiếu diện tích phòng (tính cả 2 hướng xoay và khoảng trống lối đi `60 cm`).
  4. **So sánh tối đa 3 sản phẩm** (`CompareContext.tsx` + `ComparePage.tsx`) tô sáng tự động các dòng thông số khác biệt.
  5. **Gợi ý đồng bộ không gian** theo `Style` hoặc `Category` tại `productService.getDetail`.

---

## ĐẦU RA 2 – BẢNG ĐỐI CHIẾU YÊU CẦU BẮT BUỘC & CHẤM ĐIỂM

### 1. Bảng đối chiếu 9 nhóm chức năng bắt buộc

| STT | Nhóm chức năng | Chức năng cụ thể | Mức độ triển khai | Bằng chứng thực tế trong dự án | Ghi chú |
|---:|---|---|---|---|---|
| 1 | **A. Giao diện khách hàng** | Trang chủ | **Hoàn thiện** | `client/src/pages/customer/HomePage.tsx`, `GET /api/v1/settings`, `GET /api/v1/products?featured=true` | Hiển thị Hero Banner, Shop-by-Room bento grid, Nổi bật, Phong cách, Bán chạy |
| 2 | **A. Giao diện khách hàng** | Danh mục (Không gian & Loại SP) | **Hoàn thiện** | `client/src/pages/customer/ProductsPage.tsx`, `GET /api/v1/categories` | Hỗ trợ danh mục cha–con 2 cấp (`parent_id`), lọc tự động cả danh mục con |
| 3 | **A. Giao diện khách hàng** | Tìm kiếm & Lọc sản phẩm | **Hoàn thiện** | `ProductsPage.tsx`, `GET /api/v1/products`, `GET /api/v1/products/filters` | Tìm theo tên/mã SKU; lọc giá, chất liệu, màu, phong cách, thương hiệu, `maxWidth/maxDepth/maxHeight` |
| 4 | **A. Giao diện khách hàng** | Chi tiết sản phẩm & Biến thể | **Hoàn thiện** | `ProductDetailPage.tsx`, `GET /api/v1/products/:slugOrId`, `GET /api/v1/products/:id/reviews` | Gallery ảnh, đổi giá/tồn kho theo biến thể, kiểm tra phòng, đánh giá, gợi ý đồng bộ |
| 5 | **B. Quản lý tài khoản** | Đăng ký | **Hoàn thiện** | `AuthPages.tsx` (`RegisterPage`), `POST /api/v1/auth/register` | Validate Zod, hash mật khẩu `bcryptjs`, gán role `CUSTOMER`, cấp JWT + HttpOnly cookie |
| 6 | **B. Quản lý tài khoản** | Đăng nhập | **Hoàn thiện** | `AuthPages.tsx` (`LoginPage`), `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh` | Tự động điều hướng theo role; hỗ trợ refresh token không gián đoạn |
| 7 | **B. Quản lý tài khoản** | Cập nhật thông tin cá nhân & Sổ địa chỉ | **Hoàn thiện** | `ProfilePage.tsx`, `PATCH /api/v1/users/me`, `PATCH /api/v1/auth/change-password`, `/api/v1/addresses` | Có đổi mật khẩu và CRUD nhiều địa chỉ; quên mật khẩu mới có API Backend (`forgot-password`), chưa có trang UI |
| 8 | **C. Giỏ hàng** | Thêm / Sửa / Xóa / Chọn biến thể | **Hoàn thiện** | `ProductDetailPage.tsx`, `CartPage.tsx`, `/api/v1/cart/items` | Ràng buộc biến thể `isActive`, `UNIQUE(cart_id, variant_id)` và giới hạn `stockQuantity` |
| 9 | **D. Thanh toán** | Thanh toán COD | **Hoàn thiện** | `CheckoutPage.tsx`, `POST /api/v1/orders` (`paymentMethod: "COD"`) | Tạo đơn `UNPAID`, tự chuyển `PAID` khi hoàn tất đơn `COMPLETED` |
| 10 | **D. Thanh toán** | Chuyển khoản ngân hàng | **Chưa triển khai** | Không có module đối soát chuyển khoản VietQR/ngân hàng riêng | Chưa tách riêng phương thức `BANK_TRANSFER` khỏi cổng mô phỏng |
| 11 | **D. Thanh toán** | Thanh toán thử nghiệm (Sandbox/Mock) | **Mô phỏng** | `CheckoutPage.tsx` (Mock Gateway Modal), `POST /api/v1/payments/mock-confirm` | Mô phỏng quét QR và 2 kịch bản Thành công / Thất bại ghi bảng `payments`; không giả lập VNPay/MoMo thật |
| 12 | **E. Quản lý đơn hàng** | Đặt hàng / Lịch sử / Theo dõi đơn | **Hoàn thiện** | `order.service.ts`, `ProfilePage.tsx`, `OrderDetailPage.tsx` | Đặt hàng trong `prisma.$transaction`, snapshot giá & địa chỉ, Timeline 5 bước, hủy đơn hoàn tồn kho |
| 13 | **F. Trang quản trị** | Quản lý SP, Danh mục, Khách hàng, Đơn hàng, Kho, Báo cáo | **Hoàn thiện** | `StaffOrdersPage.tsx`, `AdminProductsPage.tsx`, `AdminInventoryPage.tsx`, `AdminReportsPage.tsx`, `AdminActivityLogsPage.tsx` | Có State Machine đơn hàng, sổ cái kho `stock_before/after`, đề xuất nhập hàng Staff→Admin, Recharts, Audit Logs |
| 14 | **G. Marketing & SEO** | URL thân thiện (Slug) | **Hoàn thiện** | `slugify()` tại `generateOrderCode.ts`, route `/products/:slug` | Sinh slug tiếng Việt không dấu chuẩn |
| 15 | **G. Marketing & SEO** | Meta description | **Chưa triển khai** | `client/index.html` chỉ có `<title>` và `<meta name="viewport">` | Chưa có `<meta name="description">` tĩnh lẫn dynamic theo sản phẩm |
| 16 | **G. Marketing & SEO** | Mã giảm giá (Coupons) | **Hoàn thiện** | `AdminCouponsPage.tsx`, `coupon.service.ts`, bảng `coupons` & `coupon_usages` | Hỗ trợ giảm `%` (có trần `maxDiscount`) và cố định `VNĐ`, kiểm tra hạn dùng, đơn tối thiểu, giới hạn lượt |
| 17 | **H. Bảo mật** | Validation, RBAC, Bảo vệ mật khẩu | **Hoàn thiện** | `validate.middleware.ts`, `auth.middleware.ts`, `role.middleware.ts`, `bcryptjs` | JWT RAM + HttpOnly Refresh Cookie, RBAC kiểm chứng bằng test 401/403/422 |
| 18 | **I. Responsive** | Máy tính & Điện thoại | **Một phần** | `CustomerLayout.tsx`, `ProductsPage.tsx` responsive đầy đủ; `StaffLayout.tsx` & `AdminLayout.tsx` cố định `w-64` | Storefront mobile hoạt động tốt; trang quản trị Staff/Admin chưa có drawer sidebar trên màn hình nhỏ |

### 2. Đối chiếu thang điểm đồ án (100 điểm)

| Tiêu chí | Điểm tối đa | Đánh giá thực tế từ mã nguồn | Hạn chế cần bổ sung |
|---|---:|---|---|
| Giao diện & UX | 15 | Nhất quán bảng màu Scandinavian, phân tách 3 UI Customer/Staff/Admin, có Skeleton/Empty/Error State | Sidebar Staff/Admin chưa thu gọn trên mobile |
| Chức năng TMĐT cốt lõi | 30 | Đầy đủ và nối API thật + PostgreSQL cho mọi màn hình | Chưa có UI cho quên mật khẩu và form đăng ký newsletter |
| Cơ sở dữ liệu & Nghiệp vụ | 20 | Đủ 29 bảng Prisma, Transaction trừ/hoàn kho, State Machine, Snapshot | Chưa có khóa dòng bi quan (`FOR UPDATE`) cho đặt hàng đồng thời |
| Thanh toán & Bảo mật | 15 | JWT + HttpOnly Cookie, bcrypt, Zod, RBAC 401/403 đã test Supertest, COD + Mock Online | Chưa nối Sandbox VNPay/MoMo thật hoặc VietQR; chưa có rate limit |
| SEO & Responsive | 10 | Có slug thân thiện & responsive toàn bộ Storefront | Thiếu `<meta name="description">` trong `client/index.html` |
| Báo cáo, demo & thuyết trình | 10 | Có sẵn API Docs Swagger, OpenAPI, Neon DB live và 3 tài khoản seed | Cần thêm ảnh chụp demo thực tế & thông tin nhóm/trường |
| **Tổng cộng** | **100** | — | — |

---

## ĐẦU RA 3 – SƯỜN BÁO CÁO TIỂU LUẬN CHI TIẾT

### PHẦN ĐẦU BÁO CÁO
- Trang bìa, Trang phụ bìa, Lời cảm ơn, Nhận xét của giảng viên, Mục lục, Danh mục hình ảnh, Danh mục bảng biểu, Danh mục từ viết tắt (`API`, `B2C`, `COD`, `CRUD`, `DTO`, `ERD`, `FSC`, `JWT`, `ORM`, `RBAC`, `REST`, `SKU`, `UI/UX`).

### CHƯƠNG 1. GIỚI THIỆU ĐỀ TÀI
- `1.1.` Lý do chọn đề tài · `1.2.` Bối cảnh và vấn đề thực tiễn · `1.3.` Mục tiêu thực hiện đề tài · `1.4.` Đối tượng sử dụng hệ thống · `1.5.` Phạm vi nghiên cứu và triển khai · `1.6.` Phương pháp thực hiện · `1.7.` Công nghệ và công cụ sử dụng tổng quan · `1.8.` Kết cấu báo cáo.

### CHƯƠNG 2. CƠ SỞ LÝ THUYẾT VÀ CÔNG NGHỆ SỬ DỤNG
- `2.1.` Tổng quan về thương mại điện tử · `2.2.` Mô hình hoạt động của website TMĐT · `2.3.` Các nguyên lý áp dụng trực tiếp (*API-First OpenAPI 3.0.3*, *Modular Monolith*, *RBAC*) · `2.4.` Công nghệ và ngôn ngữ lập trình (`TypeScript 5.8`, `Node.js 24`) · `2.5.` Framework & thư viện (`React 18`, `Vite 6`, `Tailwind CSS`, `TanStack Query`, `Axios`, `React Hook Form`, `Zod`, `Recharts`, `Express 4`, `Prisma ORM 6`, `Vitest/Supertest`) · `2.6.` Hệ quản trị CSDL `PostgreSQL 16` · `2.7.` Triển khai bằng `Docker Compose` & `Neon Cloud`.

### CHƯƠNG 3. PHÂN TÍCH VÀ ĐẶC TẢ YÊU CẦU HỆ THỐNG
- `3.1.` Tổng quan hệ thống · `3.2.` Tác nhân (`Customer`, `Staff`, `Admin`) · `3.3.` Yêu cầu chức năng chi tiết · `3.4.` Yêu cầu phi chức năng · `3.5.` Đặc tả Use Case (`UC01–UC06`) · `3.6–3.8.` Quy trình nghiệp vụ Khách hàng / Nhân viên / Quản trị viên · `3.9.` Quy tắc nghiệp vụ (`ORDER_STATUS_TRANSITIONS`, hoàn kho khi hủy đơn, điều kiện đánh giá sau `COMPLETED`, tính doanh thu `COMPLETED`).

### CHƯƠNG 4. THIẾT KẾ HỆ THỐNG
- `4.1.` Kiến trúc tổng thể 3 tầng (`Client React ↔ Express /api/v1 ↔ PostgreSQL`) · `4.2.` Kiến trúc thư mục Frontend & Backend · `4.3–4.5.` Thiết kế CSDL, ERD và mô tả 29 bảng (`roles`, `users`, `employees`, `addresses`, `categories`, `brands`, `styles`, `products`, `product_variants`, `product_images`, `product_styles`, `carts`, `cart_items`, `wishlists`, `wishlist_items`, `orders`, `order_items`, `payments`, `order_status_history`, `inventory_transactions`, `inventory_requests`, `coupons`, `coupon_usages`, `reviews`, `support_tickets`, `return_requests`, `warranty_requests`, `activity_logs`, `store_settings`) · `4.6–4.7.` Thiết kế UI/UX Customer & Dashboard · `4.8.` Luồng xử lý `prisma.$transaction` & State Machine đơn hàng · `4.9–4.10.` Bảo mật JWT/HttpOnly Cookie & Thanh toán.

### CHƯƠNG 5. TRIỂN KHAI VÀ XÂY DỰNG CHỨC NĂNG
- `5.1.` Môi trường phát triển · `5.2.` Cấu trúc thư mục · `5.3.` Giao diện khách hàng · `5.4.` Quản lý tài khoản · `5.5.` Giỏ hàng & Đặt hàng · `5.6.` Quy trình thanh toán COD & Mock Payment Gateway · `5.7.` Quản lý đơn hàng · `5.8.` Trang quản trị Staff & Admin · `5.9.` Marketing & SEO (nêu rõ chưa có `meta description`) · `5.10.` Bảo mật · `5.11.` Responsive · `5.12.` Phân tích chuyên sâu chức năng đặc trưng (*Kiểm tra kích thước phòng với lối đi 60 cm*, *Lọc kích thước D×R×C*, *So sánh 3 sản phẩm tô sáng khác biệt*, *Gợi ý đồng bộ không gian*).

### CHƯƠNG 6. KIỂM THỬ VÀ ĐÁNH GIÁ KẾT QUẢ
- `6.1–6.2.` Mục tiêu & Phương pháp kiểm thử (`Vitest + Supertest`, `tsc`, `vite build`, Neon DB live probe) · `6.3–6.10.` Kiểm thử chi tiết từng phân hệ (`TC01–TC09` **Đạt** thực tế từ `api.test.ts` và build; `TC10–TC11` E2E trình duyệt đánh dấu **Chưa kiểm chứng**) · `6.11–6.12.` Kết quả kiểm thử & Đánh giá theo thang điểm 100.

### CHƯƠNG 7. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN
- `7.1–7.3.` Tổng kết kết quả & mục tiêu đạt được · `7.4–7.5.` Hạn chế & Nguyên nhân · `7.6.` Hướng phát triển (VNPay/MoMo Sandbox thật, Cloudinary, `meta description`, responsive sidebar Admin/Staff, 3D/AR) · `7.7.` Bài học kinh nghiệm.

### TÀI LIỆU THAM KHẢO & PHỤ LỤC
- Tài liệu chính thức của React, Vite, TypeScript, Tailwind CSS, TanStack Query, React Router, Express, Prisma, PostgreSQL 16, OpenAPI 3.0.3, Zod, Recharts, Vitest.
- Phụ lục hướng dẫn cài đặt, tài khoản demo, danh sách API và mã nguồn tiêu biểu.

---

## ĐẦU RA 4 – DANH SÁCH HÌNH ẢNH VÀ SƠ ĐỒ CẦN CHUẨN BỊ
- **Sơ đồ (5 sơ đồ):** Use Case tổng quát; Kiến trúc hệ thống; ERD 29 bảng; Activity Transaction đặt hàng; State Machine đơn hàng.
- **Ảnh chụp giao diện thật từ hệ thống (`http://localhost:5173`):** Trang chủ, Bộ lọc kích thước `/products`, Chi tiết + Kiểm tra phòng `/products/:slug`, Bảng so sánh `/compare`, Đăng nhập `/login`, Checkout 3 bước + Mock Payment `/checkout`, Timeline đơn hàng `/orders/:id`, Staff Dashboard/Orders/Support `/staff`, Admin Dashboard/Products/Inventory/Coupons/Activity Logs `/admin`, Swagger UI (`/api-docs`) và kết quả Vitest (`8/8 passed`).

## ĐẦU RA 5 – NHỮNG NỘI DUNG CÒN THIẾU CẦN BỔ SUNG
1. Thông tin hành chính (tên trường, khoa, môn học, giảng viên hướng dẫn, thành viên nhóm & MSSV).
2. Phân công công việc giữa các thành viên (nếu làm nhóm).
3. Kết quả test E2E thủ công trên trình duyệt (`TC10`, `TC11`) kèm 13 ảnh chụp màn hình thật khi demo.
4. Tùy chọn bổ sung trước khi nộp: thêm `<meta name="description">` vào `client/index.html` và làm responsive drawer sidebar cho `StaffLayout` / `AdminLayout`.
