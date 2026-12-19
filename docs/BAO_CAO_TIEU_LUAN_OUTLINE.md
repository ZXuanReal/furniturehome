# PHÂN TÍCH TOÀN DIỆN ĐỒ ÁN & SƯỜN BÁO CÁO TIỂU LUẬN: FURNIHOME

> **Mục đích tài liệu:** Khảo sát toàn bộ mã nguồn thực tế (`client/`, `server/`, `docs/`, `prisma/`) của hệ thống **FurniHome** và xây dựng sườn báo cáo tiểu luận học thuật hoàn chỉnh cho môn **Thương mại điện tử**.  
> **Nguyên tắc biên soạn:** Mọi nhận định, bảng đối chiếu, API, bảng cơ sở dữ liệu và kết quả kiểm thử đều bám sát mã nguồn hiện hữu; những hạng mục chưa triển khai hoặc chưa kiểm chứng được ghi rõ trung thực.

---

# ĐẦU RA 1 – TỔNG QUAN ĐỒ ÁN

## 1. Thông tin chung & Bài toán thực tế
- **Tên đề tài:** Xây dựng website kinh doanh đồ nội thất trực tuyến **FurniHome** (*Make Your Space Feel Like Home*).
- **Bài toán thực tế giải quyết:** Khác với hàng tiêu dùng thông thường, khách hàng mua đồ nội thất trực tuyến gặp 4 rào cản lớn: (1) không biết món đồ có hợp với không gian phòng và phong cách nội thất hay không; (2) khó xác định kích thước phủ bì (`Dài × Sâu × Cao`) có đặt vừa diện tích phòng thực tế và còn lối đi hay không; (3) cùng một mẫu sản phẩm nhưng có nhiều phiên bản màu sắc, chất liệu và kích thước với giá và tồn kho hoàn toàn khác nhau; (4) cần so sánh trực quan thông số giữa nhiều mẫu trước khi ra quyết định mua hàng giá trị cao.
- **Mục tiêu đồ án:** Xây dựng nền tảng thương mại điện tử B2C chuyên biệt cho ngành nội thất theo mô hình **API-First**, tách biệt giao diện và phân quyền rõ ràng cho 3 nhóm người dùng (`Customer`, `Staff`, `Admin`) trên cùng một hệ thống dữ liệu PostgreSQL thống nhất.

## 2. Đối tượng sử dụng & Vai trò hệ thống
1. **Khách hàng (`CUSTOMER`):** Khách vãng lai tìm kiếm, lọc theo không gian/kích thước, kiểm tra độ vừa phòng, so sánh sản phẩm; khách hàng đã đăng nhập thực hiện giỏ hàng, lưu yêu thích, đặt hàng, thanh toán COD/mô phỏng, theo dõi trạng thái đơn, đánh giá sản phẩm đã mua và gửi ticket hỗ trợ/đổi trả/bảo hành.
2. **Nhân viên (`STAFF`):** Tiếp nhận và xử lý quy trình đơn hàng hằng ngày (không được sửa giá sản phẩm hoặc xóa dữ liệu), ghi chú nội bộ, tra cứu tồn kho từng biến thể SKU, gửi đề xuất nhập thêm hàng cho Admin, xử lý ticket hỗ trợ khách hàng và kiểm tra ban đầu yêu cầu đổi trả.
3. **Quản trị viên (`ADMIN`):** Quản lý toàn hệ thống gồm Dashboard KPI & báo cáo doanh thu, CRUD sản phẩm đa biến thể và upload hình ảnh, danh mục phân cấp, thương hiệu, phong cách, điều chỉnh nhập/xuất/kiểm kê kho, duyệt đề xuất nhập hàng, mã giảm giá, kiểm duyệt đánh giá, duyệt đổi trả/bảo hành, quản lý khách hàng/nhân viên và tra cứu nhật ký hoạt động (`activity_logs`) *(mục Cấu hình cửa hàng `/admin/settings` đã được ẩn khỏi giao diện điều hướng Admin trong phiên bản hoàn thiện để tập trung vào nghiệp vụ cốt lõi; dữ liệu `store_settings` vẫn phục vụ hiển thị Storefront)*.

## 3. Phạm vi & Giới hạn thực tế của sản phẩm
- **Phạm vi đã triển khai:** Toàn bộ luồng thương mại điện tử B2C nội thất từ khám phá → chọn biến thể → giỏ hàng → checkout 3 bước → quản lý đơn hàng theo máy trạng thái → quản lý kho theo giao dịch → hậu mãi và báo cáo thống kê. Cơ sở dữ liệu mẫu trên Neon PostgreSQL đã được mở rộng và chuẩn hóa gồm **84 sản phẩm** thuộc 6 nhóm danh mục không gian/chủng loại, **293 biến thể SKU** (100% sản phẩm có **3–4 mẫu mã** riêng biệt), **293 hình ảnh** đa nguồn (Unsplash & Pexels) được kiểm duyệt trực quan, **5 thương hiệu** và **6 phong cách thiết kế**.
- **Giới hạn hiện tại trong mã nguồn:**
  - **Thanh toán trực tuyến:** Triển khai COD và cổng thanh toán mô phỏng (`MOCK_ONLINE` qua `/api/v1/payments/mock-confirm`), chưa kết nối sandbox/merchant thật của VNPay hoặc MoMo.
  - **Upload hình ảnh:** Dùng `multer` lưu tệp cục bộ tại `server/uploads/` (giới hạn 5MB, chỉ nhận JPG/PNG/WEBP); cấu hình Cloudinary mới dừng ở biến môi trường mẫu trong `.env.example`. Các ảnh sản phẩm mẫu sử dụng liên kết ảnh thật từ Unsplash và Pexels đã kiểm chứng HTTP `200` `image/*` và đối chiếu trực quan từng sản phẩm.
  - **Không làm AR/3D và AI gợi ý hành vi:** Đúng định hướng tài liệu thiết kế, thay thế bằng công cụ kiểm tra kích thước phòng và gợi ý sản phẩm đồng bộ theo phong cách/danh mục.
  - **Quên mật khẩu:** Backend có sẵn endpoint `POST /auth/forgot-password` và `POST /auth/reset-password` (trả `demoResetToken` thay vì gửi email SMTP thật), Frontend hiện chưa dựng màn hình giao diện riêng cho 2 bước này.

## 4. Công nghệ & Kiến trúc hệ thống
- **Frontend (`furnihome/client/`):** React 18, Vite 6, TypeScript 5.8, Tailwind CSS 3.4, React Router v7, TanStack Query v5, Axios (kèm interceptor hàng đợi refresh token), React Hook Form + Zod, Recharts v2, Lucide React, Sonner, `openapi-typescript`.
- **Backend (`furnihome/server/`):** Node.js v24, Express 4, TypeScript 5.8, Prisma ORM v6, PostgreSQL 16 (đang vận hành trên Neon Cloud region `aws-ap-southeast-1`), JWT (`jsonwebtoken`) + HttpOnly Refresh Cookie + `bcryptjs`, Zod, Multer, Swagger UI (`yamljs` + `swagger-ui-express`), Vitest + Supertest.
- **Kiến trúc tổng thể:** **Modular Monolith kết hợp Layered Architecture** theo chuẩn **API-First**:
  - Hợp đồng chuẩn duy nhất đặt tại `docs/openapi.yaml` (OpenAPI 3.0.3), sinh type tự động sang `client/src/lib/api/types/schema.d.ts`.
  - Backend phân tầng `routes → middlewares (authenticate, authorize, validate) → controller → service → Prisma ORM → PostgreSQL`.
  - Toàn bộ phản hồi đi qua `serializeData` (`server/src/utils/ApiResponse.ts`) để chuyển đổi an toàn `BigInt` → `string` và Prisma `Decimal` → `number`.

## 5. Điểm đặc trưng riêng của đề tài Nội thất
1. **Mô hình Product → Product Variants chuyên biệt nội thất (3–4 mẫu mã/sản phẩm):** Mỗi biến thể (`product_variants`) lưu riêng `sku`, `color`, `color_hex`, `material`, kích thước `width_cm × depth_cm × height_cm`, `price`, `original_price`, `stock_quantity`, `min_stock_level`. Tại `ProductDetailPage.tsx`, khi người dùng chuyển đổi biến thể, giao diện tự động đối chiếu `variantId` để cập nhật hình ảnh, giá bán và tồn kho tương ứng.
2. **Bộ lọc đa chiều kèm kích thước tối đa (`maxWidth`, `maxDepth`, `maxHeight`) & Sắp xếp độ phổ biến:** Khách hàng lọc chính xác sản phẩm vừa với hốc tường hoặc diện tích đặt đồ trong `ProductsPage.tsx` kết hợp truy vấn biến thể tại `product.service.ts`; danh sách *Chất liệu* (mặc định 6 mục) và *Màu sắc* (mặc định 8 màu) được sắp xếp giảm dần theo tần suất xuất hiện và có cơ chế *Xem thêm / Thu gọn* giúp giao diện gọn gàng khi dữ liệu mở rộng.
3. **Công cụ Kiểm tra kích thước phòng (Room Size Checker):** Tích hợp trực tiếp tại `ProductDetailPage.tsx`, đối chiếu kích thước phủ bì biến thể đang chọn với chiều rộng/chiều dài khu vực đặt đồ (tính cả 2 chiều xoay và chừa tối thiểu `60 cm` lối đi) để đưa ra cảnh báo *Vừa vặn lý tưởng / Hơi chật lối đi / Lớn hơn không gian*.
4. **Bảng so sánh thông số tối đa 3 sản phẩm (`ComparePage.tsx` + `CompareContext.tsx`):** Thanh so sánh nổi cố định toàn cục; đối chiếu giá, chất liệu, màu sắc, kích thước `R×S×C`, phong cách, bảo hành, tự động tô sáng các dòng thông số có sự khác biệt.
5. **Gợi ý phối hợp đồng bộ không gian:** Truy vấn tự động các sản phẩm cùng `Style` hoặc `Category` tại `productService.getDetail` để gợi ý bàn trà, đèn, thảm đồng bộ khi khách xem sofa/giường.

---

# ĐẦU RA 2 – BẢNG ĐỐI CHIẾU YÊU CẦU BẮT BUỘC & CHẤM ĐIỂM

## 1. Bảng đối chiếu 9 nhóm chức năng bắt buộc

| STT | Nhóm chức năng | Chức năng cụ thể | Mức độ triển khai | Bằng chứng thực tế trong dự án | Ghi chú |
|---:|---|---|---|---|---|
| 1 | **A. Giao diện khách hàng** | Trang chủ | **Hoàn thiện** | `client/src/pages/customer/HomePage.tsx`, `GET /api/v1/settings`, `GET /api/v1/products?featured=true` | Hiển thị Hero Banner, Shop-by-Room bento grid, Nổi bật, Phong cách, Bán chạy |
| 2 | **A. Giao diện khách hàng** | Danh mục (Không gian & Loại SP) | **Hoàn thiện** | `client/src/pages/customer/ProductsPage.tsx`, `GET /api/v1/categories` | Hỗ trợ danh mục cha–con 2 cấp (`parent_id`), lọc tự động cả danh mục con |
| 3 | **A. Giao diện khách hàng** | Tìm kiếm & Lọc sản phẩm | **Hoàn thiện** | `ProductsPage.tsx`, `GET /api/v1/products`, `GET /api/v1/products/filters` (`product.service.ts`) | Tìm theo tên/mã SKU; lọc giá, phong cách, thương hiệu, `maxWidth/maxDepth/maxHeight`; chất liệu/màu sắp xếp theo tần suất, thu gọn mặc định 6/8 mục kèm Xem thêm/Thu gọn |
| 4 | **A. Giao diện khách hàng** | Chi tiết sản phẩm & Biến thể | **Hoàn thiện** | `ProductDetailPage.tsx`, `GET /api/v1/products/:slugOrId`, `GET /api/v1/products/:id/reviews` | 84 sản phẩm × 3–4 biến thể; tự động đổi ảnh chính theo `variantId`, cập nhật giá/tồn kho, kiểm tra phòng, đánh giá, gợi ý đồng bộ |
| 5 | **B. Quản lý tài khoản** | Đăng ký | **Hoàn thiện** | `AuthPages.tsx` (`RegisterPage`), `POST /api/v1/auth/register` | Validate Zod, hash mật khẩu `bcryptjs`, gán role `CUSTOMER`, cấp JWT + HttpOnly cookie |
| 6 | **B. Quản lý tài khoản** | Đăng nhập | **Hoàn thiện** | `AuthPages.tsx` (`LoginPage`), `POST /api/v1/auth/login`, `POST /api/v1/auth/refresh` | Tự động điều hướng theo role; hỗ trợ refresh token không gián đoạn |
| 7 | **B. Quản lý tài khoản** | Cập nhật thông tin cá nhân & Sổ địa chỉ | **Hoàn thiện** | `ProfilePage.tsx`, `PATCH /api/v1/users/me`, `PATCH /api/v1/auth/change-password`, `/api/v1/addresses` | Có đổi mật khẩu và CRUD nhiều địa chỉ; quên mật khẩu mới có API Backend (`forgot-password`), chưa có trang UI |
| 8 | **C. Giỏ hàng** | Thêm sản phẩm | **Hoàn thiện** | `ProductDetailPage.tsx`, `WishlistPage.tsx`, `POST /api/v1/cart/items` | Kiểm tra biến thể `isActive` và giới hạn `stockQuantity` trước khi thêm |
| 9 | **C. Giỏ hàng** | Sửa số lượng | **Hoàn thiện** | `CartPage.tsx`, `PATCH /api/v1/cart/items/:id` | Stepper tăng/giảm có ràng buộc tồn kho trên cả UI và Backend |
| 10 | **C. Giỏ hàng** | Xóa sản phẩm | **Hoàn thiện** | `CartPage.tsx`, `DELETE /api/v1/cart/items/:id`, `DELETE /api/v1/cart` | Cập nhật tức thì qua TanStack Query invalidation |
| 11 | **C. Giỏ hàng** | Chọn biến thể / Số lượng | **Hoàn thiện** | `ProductDetailPage.tsx`, `product_variants` | Chọn đúng biến thể (màu/chất liệu/kích thước) lưu `UNIQUE(cart_id, variant_id)` |
| 12 | **D. Thanh toán** | Thanh toán COD | **Hoàn thiện** | `CheckoutPage.tsx`, `POST /api/v1/orders` (`paymentMethod: "COD"`) | Tạo đơn `UNPAID`, tự chuyển `PAID` khi nhân viên/admin hoàn tất đơn `COMPLETED` |
| 13 | **D. Thanh toán** | Chuyển khoản ngân hàng | **Chưa triển khai** | Không có module đối soát chuyển khoản VietQR/ngân hàng riêng | Chưa tách riêng phương thức `BANK_TRANSFER` khỏi cổng mô phỏng |
| 14 | **D. Thanh toán** | Thanh toán thử nghiệm (Sandbox/Mock) | **Mô phỏng** | `CheckoutPage.tsx` (Mock Gateway Modal), `POST /api/v1/payments/mock-confirm` | Mô phỏng quét QR và 2 kịch bản Thành công / Thất bại ghi vào bảng `payments`; không giả lập VNPay/MoMo thật |
| 15 | **E. Quản lý đơn hàng** | Đặt hàng | **Hoàn thiện** | `order.service.ts` (`createOrder`), `CheckoutPage.tsx` | Chạy trong `prisma.$transaction`: snapshot địa chỉ & giá biến thể, trừ kho, ghi `inventory_transactions`, áp mã giảm giá |
| 16 | **E. Quản lý đơn hàng** | Xem lịch sử đơn hàng | **Hoàn thiện** | `ProfilePage.tsx` (Tab Đơn hàng), `GET /api/v1/orders` | Liệt kê đơn đã đặt kèm trạng thái đơn & trạng thái thanh toán |
| 17 | **E. Quản lý đơn hàng** | Theo dõi trạng thái đơn hàng | **Hoàn thiện** | `OrderDetailPage.tsx`, `GET /api/v1/orders/:id`, `POST /api/v1/orders/:id/cancel` | Timeline 5 bước trực quan + bảng lịch sử `order_status_history` + hủy đơn hoàn tồn kho |
| 18 | **F. Trang quản trị** | Quản lý sản phẩm & biến thể | **Hoàn thiện** | `AdminProductsPage.tsx`, `/api/v1/admin/products` | CRUD sản phẩm nhiều biến thể, upload ảnh, tự động chuyển `INACTIVE` nếu đã có đơn |
| 19 | **F. Trang quản trị** | Quản lý danh mục, thương hiệu, phong cách | **Hoàn thiện** | `AdminCategoriesPage.tsx`, `AdminBrandsStylesPage.tsx`, `/api/v1/admin/categories|brands|styles` | Hỗ trợ cây danh mục cha–con (5 thương hiệu, 6 phong cách) |
| 20 | **F. Trang quản trị** | Quản lý khách hàng & nhân viên | **Hoàn thiện** | `AdminUsersPage.tsx`, `AdminEmployeesPage.tsx`, `/api/v1/admin/users`, `/api/v1/admin/employees` | Khóa/mở khóa tài khoản; tạo tài khoản Staff gắn bảng `employees` |
| 21 | **F. Trang quản trị** | Quản lý đơn hàng (Staff & Admin) | **Hoàn thiện** | `StaffOrdersPage.tsx`, `AdminOrdersPage.tsx`, `order.service.ts` (`ORDER_STATUS_TRANSITIONS`) | Ràng buộc chuyển trạng thái hợp lệ (State Machine), hoàn kho khi hủy, lưu lịch sử & ghi chú nội bộ; sửa chống vỡ dòng bảng (`whitespace-nowrap`) |
| 22 | **F. Bổ sung nâng cao** | Quản lý kho, Báo cáo, Hậu mãi, Audit Logs | **Hoàn thiện** | `AdminInventoryPage.tsx`, `AdminReportsPage.tsx`, `AdminReturnsWarrantiesPage.tsx`, `AdminActivityLogsPage.tsx` | Vượt phạm vi tối thiểu: có sổ cái kho `stock_before/after`, đề xuất nhập hàng Staff→Admin, Recharts, Audit Logs; màn hình `/admin/settings` đã ẩn khỏi sidebar & router Admin (`AdminLayout.tsx`, `App.tsx`) |
| 23 | **G. Marketing & SEO** | URL thân thiện (Slug) | **Hoàn thiện** | `slugify()` tại `generateOrderCode.ts`, route `/products/:slug`, `GET /api/v1/products/:slugOrId` | Sinh slug tiếng Việt không dấu chuẩn cho sản phẩm, danh mục, thương hiệu, phong cách |
| 24 | **G. Marketing & SEO** | Meta description | **Chưa triển khai** | Kiểm tra `client/index.html` chỉ có `<title>` và `<meta name="viewport">` | Chưa có `<meta name="description">` tĩnh lẫn dynamic theo trang sản phẩm |
| 25 | **G. Marketing & SEO** | Mã giảm giá (Coupons) | **Hoàn thiện** | `AdminCouponsPage.tsx`, `coupon.service.ts`, `POST /api/v1/coupons/validate`, bảng `coupons` & `coupon_usages` | Hỗ trợ giảm `%` (có trần `maxDiscount`) và cố định `VNĐ`, kiểm tra hạn dùng, đơn tối thiểu, giới hạn lượt |
| 26 | **H. Bảo mật** | Kiểm tra dữ liệu đầu vào | **Hoàn thiện** | `validate.middleware.ts` + Zod schemas ở từng module Backend; React Hook Form + Zod ở Frontend | Trả mã `422 VALIDATION_ERROR` kèm danh sách lỗi chi tiết từng trường |
| 27 | **H. Bảo mật** | Phân quyền người dùng (RBAC) | **Hoàn thiện** | `authenticate`, `authorize(...roles)` tại Backend; `ProtectedRoute`, `RoleRoute` tại Frontend | Xác minh role tại mọi route `/staff/*` và `/admin/*`; đã kiểm chứng bằng test 401/403 |
| 28 | **H. Bảo mật** | Bảo vệ mật khẩu & Phiên đăng nhập | **Hoàn thiện** | `bcryptjs` (10 salt rounds), JWT access token lưu RAM JS + refresh token HttpOnly cookie | Không lưu access token/mật khẩu nhạy cảm trong `localStorage`; Helmet + CORS credentials |
| 29 | **I. Responsive** | Hoạt động trên máy tính | **Hoàn thiện** | Toàn bộ layout Customer, Staff, Admin dùng Tailwind responsive grid | Tối ưu hiển thị desktop 1280px+ |
| 30 | **I. Responsive** | Hoạt động trên điện thoại | **Một phần** | `CustomerLayout.tsx` có menu mobile + filter drawer; `StaffLayout.tsx` & `AdminLayout.tsx` cố định `w-64` | Giao diện khách hàng responsive đầy đủ; trang quản trị Staff/Admin chưa có nút thu gọn sidebar trên màn hình nhỏ |

## 2. Đối chiếu thang điểm đồ án (100 điểm)

| Tiêu chí | Điểm tối đa | Đánh giá thực tế từ mã nguồn | Điểm mạnh nổi bật | Hạn chế / Nội dung cần hoàn thiện thêm |
|---|---:|---|---|---|
| **Giao diện và trải nghiệm người dùng** | 15 | Đáp ứng rất tốt trên cả 3 phân hệ Customer, Staff và Admin với bảng màu **Earthy Scandinavian Semantic Palette** (`#F7F4EF`, `#E8DED0`, `#B69A7B`, `#333A32`, cùng bộ màu ngữ nghĩa đất/xô thơm/cát/đất nung cho Toast, `StatusBadge`, KPI cards), `Playfair Display` + `Be Vietnam Pro`, Skeleton, Empty/Error State. | Thẩm mỹ thống nhất xuyên suốt từ Storefront sang Staff/Admin; bộ lọc thu gọn gọn gàng; bảng đơn hàng không bị vỡ dòng; 84 sản phẩm dùng 100% ảnh nội thất kiểm duyệt trực quan; tính năng kiểm tra kích thước phòng và thanh so sánh nổi giải quyết đúng tâm lý người mua nội thất. | Staff/Admin Dashboard chưa có drawer sidebar cho mobile; hình ảnh mẫu sử dụng URL ảnh thật từ Unsplash và Pexels thay cho kho CDN riêng. |
| **Chức năng thương mại điện tử cốt lõi** | 30 | Đáp ứng đầy đủ và xuyên suốt từ Database → API → UI: danh mục, tìm kiếm, lọc đa chiều, 3–4 biến thể/sản phẩm, giỏ hàng, yêu thích, đặt hàng, theo dõi đơn, đánh giá, hỗ trợ, đổi trả, bảo hành. | Không có màn hình "chết": mọi thao tác CRUD trên Customer, Staff, Admin đều nối API thật và lưu PostgreSQL. Dữ liệu demo phong phú với 84 sản phẩm thuộc đủ 6 danh mục và 293 biến thể. | Chưa có giao diện UI cho luồng Quên mật khẩu (dù Backend đã có API); trang chủ có khối Newsletter nhưng chưa làm form đăng ký nhận tin thực tế. |
| **Cơ sở dữ liệu và xử lý nghiệp vụ** | 20 | Xuất sắc: triển khai đủ 27 bảng ERD + 2 bảng bổ trợ (`inventory_requests`, `store_settings`) trong Prisma Schema. | Xử lý đặt hàng & trừ/hoàn tồn kho nguyên tử trong `prisma.$transaction`; lưu snapshot `order_items` và địa chỉ; State Machine chặn chuyển trạng thái đơn sai luồng; có `inventory_transactions` và `activity_logs`. | Chưa có khóa dòng bi quan (`SELECT ... FOR UPDATE`) cho tình huống 2 khách đặt cùng 1 giây sản phẩm cuối cùng (hiện dựa vào tuần tự kiểm tra trong transaction). |
| **Thanh toán và bảo mật** | 15 | Bảo mật tốt (`bcryptjs`, JWT access trong bộ nhớ + refresh cookie HttpOnly, Zod validation, RBAC 3 vai trò, Helmet, không lộ stack trace ở production). Thanh toán hỗ trợ COD + Mock Online Gateway. | Có unit/integration test tự động bằng Supertest chứng minh chặn 401, 403 RBAC, 422 validation; phân tách rõ quyền Staff (không sửa giá/xóa sản phẩm) và Admin. | Chưa tích hợp cổng thanh toán Sandbox bên thứ ba thật (VNPay/MoMo) hoặc chuyển khoản VietQR; chưa áp dụng `express-rate-limit` cho endpoint login. |
| **SEO và thiết kế responsive** | 10 | Có URL slug thân thiện tiếng Việt và responsive hoàn chỉnh cho toàn bộ phân hệ Khách hàng. | Cấu trúc breadcrumb, semantic headings, filter drawer trên mobile ở `ProductsPage`. | Thiếu `<meta name="description">` và thẻ Open Graph trong `client/index.html` / từng trang chi tiết sản phẩm; sidebar Staff/Admin cố định `w-64`. |
| **Báo cáo, demo và thuyết trình** | 10 | Đã có sẵn hệ thống tài liệu kỹ thuật (`PROJECT_AUDIT.md`, `UI_UX_ANALYSIS.md`, `openapi.yaml`, `API_CONTRACT.md`, Swagger UI `/api-docs`, seed dữ liệu 84 sản phẩm / 293 biến thể + 3 tài khoản test nhanh). | Có sẵn Database sống trên Neon PostgreSQL (đã kiểm chứng 89/89 URL ảnh HTTP 200) và tài liệu Swagger trực quan phục vụ demo trực tiếp cho giảng viên. | Cần bổ sung ảnh chụp màn hình chạy thực tế, thông tin sinh viên/môn học và biên bản kiểm thử E2E thủ công trên trình duyệt. |
| **Tổng cộng** | **100** | — | — | — |

---

# ĐẦU RA 3 – SƯỜN BÁO CÁO TIỂU LUẬN CHI TIẾT

## PHẦN ĐẦU BÁO CÁO
- **Trang bìa & Trang phụ bìa:** Tên trường, khoa, môn học (*Thương mại điện tử*), tên đề tài (*Xây dựng website kinh doanh đồ nội thất trực tuyến FurniHome*), giảng viên hướng dẫn, thông tin sinh viên thực hiện, học kỳ/năm học *(cần sinh viên điền bổ sung)*.
- **Lời cảm ơn & Nhận xét của giảng viên.**
- **Mục lục, Danh mục hình ảnh, Danh mục bảng biểu, Danh mục từ viết tắt** (`API`, `B2C`, `COD`, `CRUD`, `DTO`, `ERD`, `FSC`, `JWT`, `ORM`, `RBAC`, `REST`, `SKU`, `UI/UX`).

---

## CHƯƠNG 1. GIỚI THIỆU ĐỀ TÀI
- **1.1. Lý do chọn đề tài:** Xu hướng số hóa ngành bán lẻ nội thất tại Việt Nam và những khó khăn đặc thù khi khách hàng chọn mua sofa, bàn ăn, giường ngủ qua mạng.
  - *Nguồn trong dự án:* `User/Docs/business-user.md` (Phần mở đầu & Định vị sản phẩm).
- **1.2. Bối cảnh và vấn đề thực tiễn:** Khoảng trống của các website bán hàng thông thường khi áp dụng cho nội thất (thiếu quản lý biến thể kích thước–màu–chất liệu, thiếu kiểm tra diện tích phòng, thiếu quản lý tồn kho theo từng phiên bản SKU).
- **1.3. Mục tiêu thực hiện đề tài:** Xây dựng nền tảng **FurniHome** hoàn chỉnh cả Storefront (B2C) và hệ thống quản trị nội bộ (Staff + Admin) theo chuẩn API-First, đảm bảo dữ liệu giao dịch nhất quán trong PostgreSQL.
- **1.4. Đối tượng sử dụng hệ thống:** Mô tả 3 tác nhân (`Customer`, `Staff`, `Admin`) và khách vãng lai.
- **1.5. Phạm vi nghiên cứu và triển khai:** Nêu rõ phạm vi đã xây dựng (29 bảng CSDL, 3 phân hệ web, 5 tính năng đặc trưng nội thất, cơ sở dữ liệu demo chuẩn hóa gồm 84 sản phẩm thuộc 6 danh mục, 293 biến thể SKU với 3–4 mẫu mã/sản phẩm, 293 ảnh kiểm duyệt, 5 thương hiệu, 6 phong cách, thanh toán COD & Mock Payment Gateway) và giới hạn chưa triển khai (AR/3D, cổng thanh toán ngân hàng/VNPay thật, email SMTP thật).
- **1.6. Phương pháp thực hiện:** Quy trình phân tích nghiệp vụ → Thiết kế UI/UX từ bộ mẫu tham khảo → API-First (`openapi.yaml`) → Triển khai theo Vertical Slice → Kiểm thử tích hợp & kiểm duyệt trực quan dữ liệu.
- **1.7. Công nghệ và công cụ sử dụng tổng quan:** Tóm tắt stack React + Vite + TypeScript + Tailwind CSS, Node.js + Express + Prisma, PostgreSQL 16 (Neon Cloud).
- **1.8. Kết cấu báo cáo:** Giới thiệu ngắn gọn nội dung từ Chương 1 đến Chương 7.

---

## CHƯƠNG 2. CƠ SỞ LÝ THUYẾT VÀ CÔNG NGHỆ SỬ DỤNG
*(Lưu ý học thuật: Chỉ trình bày các công nghệ thực sự có mặt trong `client/package.json`, `server/package.json` và `docker-compose.yml`.)*

- **2.1. Tổng quan về thương mại điện tử:** Khái niệm, lợi ích và đặc thù của thương mại điện tử B2C trong ngành hàng nội thất có kích thước cồng kềnh và giá trị đơn hàng cao.
- **2.2. Mô hình hoạt động của website thương mại điện tử:** Quy trình chuyển đổi khách hàng (Tìm kiếm theo không gian → Đánh giá thông số/kích thước → So sánh → Giỏ hàng → Đặt hàng → Hậu mãi) và quy trình vận hành Back-office (Tiếp nhận → Đóng gói → Giao lắp → Báo cáo).
- **2.3. Các nguyên lý thiết kế sử dụng trực tiếp trong đề tài:**
  - *API-First Development:* Sử dụng OpenAPI 3.0.3 (`docs/openapi.yaml`) làm Single Source of Truth và `openapi-typescript` để đồng bộ kiểu dữ liệu Frontend–Backend.
  - *Modular Monolith & Layered Architecture:* Tách tầng `Routes → Validation → Controller → Service → Prisma ORM`.
  - *RBAC (Role-Based Access Control) & Stateless JWT + Refresh Cookie.*
- **2.4. Công nghệ và ngôn ngữ lập trình sử dụng:** TypeScript 5.8 (trên cả Client và Server), Node.js v24.
- **2.5. Framework, thư viện và công cụ hỗ trợ:**
  - *Frontend:* React 18, Vite 6, Tailwind CSS 3.4, React Router v7, TanStack Query v5, Axios, React Hook Form, Zod, Recharts v2, Lucide React, Sonner.
  - *Backend:* Express 4, Prisma ORM v6, `bcryptjs`, `jsonwebtoken`, Zod, Multer, Swagger UI Express, Vitest & Supertest.
- **2.6. Hệ quản trị cơ sở dữ liệu:** PostgreSQL 16 (kiểu `BIGINT`, `NUMERIC(15,2)`, `JSONB`, `TIMESTAMPTZ`, ACID Transaction).
- **2.7. Công nghệ và phương thức triển khai hệ thống:** Docker Compose (`postgres:16-alpine`) cho môi trường local và Neon Cloud PostgreSQL (serverless Postgres 16) cho môi trường đám mây.
- *Bảng/Sơ đồ nên chèn:* Bảng tổng hợp phiên bản công nghệ từ `package.json`.

---

## CHƯƠNG 3. PHÂN TÍCH VÀ ĐẶC TẢ YÊU CẦU HỆ THỐNG
- **3.1. Tổng quan hệ thống:** Phân tích luồng dữ liệu khép kín giữa Khách hàng – Nhân viên – Quản trị viên.
- **3.2. Xác định các tác nhân sử dụng hệ thống:**
  - *Khách vãng lai / Khách hàng (`CUSTOMER`):* Khám phá, lọc, so sánh, đặt hàng, đánh giá, gửi yêu cầu hậu mãi.
  - *Nhân viên (`STAFF`):* Xử lý đơn hàng trong phạm vi quyền hạn, xem tồn kho, gửi đề xuất nhập kho, trả lời ticket, kiểm tra ban đầu đổi trả.
  - *Quản trị viên (`ADMIN`):* Toàn quyền quản lý danh mục, sản phẩm/biến thể, kho, khuyến mãi, nhân sự và audit logs *(riêng giao diện Cấu hình cửa hàng trên Admin đã được ẩn khỏi menu điều hướng và router để giữ tập trung vào vận hành kinh doanh)*.
- **3.3. Phân tích yêu cầu chức năng:** Trình bày chi tiết đầu vào – xử lý – đầu ra của các nhóm: (1) Tài khoản & Bảo mật, (2) Danh mục & Sản phẩm đa biến thể, (3) Tìm kiếm/Lọc kích thước/So sánh/Kiểm tra phòng, (4) Giỏ hàng & Checkout 3 bước, (5) Xử lý đơn hàng & Tồn kho, (6) Khuyến mãi & Đánh giá, (7) Hỗ trợ/Đổi trả/Bảo hành, (8) Báo cáo & Audit Logs.
- **3.4. Phân tích yêu cầu phi chức năng:** Tính nhất quán dữ liệu (ACID Transaction khi đặt hàng/hủy đơn), bảo mật (bcrypt, HttpOnly cookie, RBAC phía server), khả năng phản hồi giao diện (Skeleton, Empty/Error State, Toast), Responsive trên màn hình khách hàng.
- **3.5. Đặc tả các trường hợp sử dụng (Use Case):** Đặc tả chi tiết dạng bảng (Tác nhân, Tiền điều kiện, Luồng chính, Luồng ngoại lệ, Hậu điều kiện) cho các Use Case trọng tâm: *UC01 Đăng ký/Đăng nhập*, *UC02 Lọc sản phẩm theo kích thước & Kiểm tra vừa phòng*, *UC03 So sánh 3 sản phẩm*, *UC04 Đặt hàng & Trừ kho Transaction*, *UC05 Xử lý đơn hàng theo State Machine*, *UC06 Quản lý nhập/xuất kho*.
- **3.6 – 3.8. Phân tích quy trình nghiệp vụ (Khách hàng, Nhân viên, Quản trị viên).**
- **3.9. Các quy tắc nghiệp vụ và điều kiện xử lý quan trọng:**
  - Ràng buộc chuyển trạng thái đơn hàng (`ORDER_STATUS_TRANSITIONS` trong `server/src/constants/enums.ts`).
  - Khách hàng chỉ được hủy đơn ở `PENDING` hoặc `CONFIRMED`; khi hủy tự động hoàn tồn kho một lần duy nhất (`RETURN` trong `inventory_transactions`).
  - Chỉ đánh giá được sản phẩm từ `order_item_id` thuộc đơn đã `COMPLETED`, mỗi `order_item_id` chỉ đánh giá 1 lần.
  - Doanh thu thống kê Dashboard chỉ tính các đơn có `order_status = COMPLETED`.
  - Sản phẩm đã phát sinh đơn hàng không cho phép xóa cứng mà chuyển sang `INACTIVE` để bảo toàn lịch sử.
- *Sơ đồ cần chèn:* Sơ đồ Use Case tổng quát; Sơ đồ Activity quy trình đặt hàng & kiểm tra tồn kho; Sơ đồ State Machine trạng thái đơn hàng.

---

## CHƯƠNG 4. THIẾT KẾ HỆ THỐNG
- **4.1. Kiến trúc tổng thể hệ thống:** Trình bày sơ đồ kiến trúc 3 tầng (React SPA ↔ Express REST API `/api/v1` ↔ PostgreSQL) và cấu trúc Modular Monolith.

```mermaid
flowchart LR
    UI["React 18 + Vite + Tailwind<br/>(Customer · Staff · Admin)"] -->|"Axios + JWT + TanStack Query<br/>REST JSON /api/v1"| API["Express.js Modular Monolith<br/>Routes → Validation → Controller → Service"]
    API -->|"Prisma ORM v6<br/>Transactions & Queries"| DB[("PostgreSQL 16<br/>29 Tables")]
    API -->|"Multer"| FS["Local Uploads (/uploads)"]
```

- **4.2. Thiết kế kiến trúc Frontend và Backend:**
  - *Frontend:* Tổ chức theo `contexts/`, `lib/api/`, `features/api/`, `components/common|layout|product/`, `pages/customer|staff|admin|auth/`, `routes/RouteGuards.tsx`.
  - *Backend:* Cấu trúc từng module trong `server/src/modules/` với tách biệt `.validation.ts`, `.controller.ts`, `.service.ts`, `.routes.ts`.
- **4.3 – 4.5. Thiết kế cơ sở dữ liệu, ERD và Mô tả chi tiết 29 bảng:**
  - Tổng hợp từ `server/prisma/schema.prisma` (27 bảng ERD gốc + 2 bảng bổ trợ nghiệp vụ):

| Nhóm | Bảng dữ liệu (Tên bảng DB) | Khóa chính & Khóa ngoại chính | Vai trò nghiệp vụ |
|---|---|---|---|
| **1. Người dùng & Phân quyền** | `roles`, `users`, `employees`, `addresses` | `users.role_id → roles.id`; `employees.user_id → users.id (UNIQUE)`; `addresses.user_id → users.id` | Quản lý 3 vai trò thống nhất trong bảng `users`, hồ sơ nhân viên và sổ địa chỉ nhiều địa chỉ (1 mặc định) |
| **2. Sản phẩm nội thất** | `categories`, `brands`, `styles`, `products`, `product_variants`, `product_images`, `product_styles` | `categories.parent_id → categories.id`; `product_variants.product_id → products.id`; `product_images.variant_id → product_variants.id`; PK kép `product_styles(product_id, style_id)` | Phân loại theo không gian/cấp con, quản lý biến thể `SKU`, màu hex, chất liệu, `width_cm/height_cm/depth_cm`, giá và tồn kho riêng |
| **3. Giỏ hàng & Yêu thích** | `carts`, `cart_items`, `wishlists`, `wishlist_items` | `carts.user_id` (`UNIQUE`), `UNIQUE(cart_id, variant_id)`; `wishlists.user_id` (`UNIQUE`), `UNIQUE(wishlist_id, product_id)` | Lưu giỏ hàng theo từng biến thể SKU và danh sách yêu thích theo sản phẩm |
| **4. Đơn hàng & Thanh toán** | `orders`, `order_items`, `payments`, `order_status_history` | `orders.user_id/address_id/coupon_id/processed_by`; `order_items.order_id/variant_id`; `payments.order_id`; `order_status_history.order_id/changed_by` | Lưu snapshot giá, mô tả biến thể và địa chỉ tại thời điểm đặt hàng; theo dõi nhiều lần thanh toán và lịch sử trạng thái |
| **5. Kho hàng** | `inventory_transactions`, `inventory_requests` | `inventory_transactions.variant_id/user_id`; `inventory_requests.variant_id/requested_by/reviewed_by` | Sổ cái biến động kho (`stock_before`, `quantity`, `stock_after`) và luồng Staff gửi yêu cầu nhập kho lên Admin duyệt |
| **6. Khuyến mãi** | `coupons`, `coupon_usages` | `coupons.code (UNIQUE)`; `coupon_usages.coupon_id/user_id/order_id` | Lưu mã giảm giá `%` hoặc tiền cố định, hạn dùng, lượt dùng và nhật ký sử dụng theo đơn |
| **7. Đánh giá** | `reviews` | `reviews.user_id/product_id`; `reviews.order_item_id (UNIQUE)` | Ràng buộc mỗi sản phẩm trong một đơn hàng hoàn thành chỉ được đánh giá 1 lần |
| **8. Hỗ trợ, Hậu mãi & Hệ thống** | `support_tickets`, `return_requests`, `warranty_requests`, `activity_logs`, `store_settings` | `support_tickets.customer_id/assigned_staff_id/order_id`; `return_requests.order_id/customer_id/approved_by`; `warranty_requests.order_item_id/handled_by`; `activity_logs.user_id` | Quản lý tư vấn CSKH, đổi trả, bảo hành, nhật ký thao tác hệ thống và cấu hình cửa hàng/banner |

- **4.6 – 4.7. Thiết kế giao diện người dùng (UI/UX) & Giao diện quản trị:**
  - Trích xuất từ `UI_UX_ANALYSIS.md` — Bảng màu nền Scandinavian (`#F7F4EF`, `#E8DED0`, `#B69A7B`, `#76624F`, `#333A32`), phân cấp font `Playfair Display` + `Be Vietnam Pro`, tách riêng 3 layout (`CustomerLayout`, `StaffLayout`, `AdminLayout`).
  - **Hệ màu ngữ nghĩa Earthy Scandinavian Semantic Palette:** Chuẩn hóa đồng bộ cho Toast thông báo (`App.tsx`), `StatusBadge` (`Feedback.tsx`, `utils.ts`), thẻ KPI Staff/Admin và các nút cảnh báo, thay thế hoàn toàn màu pastel mặc định gắt mắt: *Thành công / Hoàn thành / Đã thanh toán / Còn hàng* (`#EDF2EC` / chữ `#2F4432` / viền `#C8D6C6`); *Chờ xác nhận / Cảnh báo / Sắp hết* (`#F7F1E4` / `#7D5A2B` / `#E4D3B3`); *Đã xác nhận / Đang mở / Hoàn tiền* (`#EEF1F3` / `#3B4F5C` / `#CED8DE`); *Đang chuẩn bị / Đang xử lý* (`#F2EDE6` / `#5F4D3D` / `#D9CCB9`); *Đang giao hàng* (`#EAECE8` / `#3B4A3E` / `#C6CFC7`); *Đã hủy / Lỗi / Hết hàng / Giảm giá / Xóa* (`#FBF1EE` / `#943B2E` / `#E6C5BC` và `#9E4435`).
  - Áp dụng đồng bộ nền kem ấm `#F7F4EF` cho cả `StaffLayout` và `AdminLayout`, kết hợp `whitespace-nowrap` trên `StatusBadge` và cột bảng đơn hàng để chống vỡ dòng.
- **4.8. Thiết kế quy trình xử lý nghiệp vụ (Transaction đặt hàng & State Machine):**

```mermaid
flowchart TD
    A["Checkout: POST /api/v1/orders"] --> B["Bắt đầu prisma.$transaction"]
    B --> C{"Giỏ hàng có SP & đủ tồn kho?"}
    C -- Không --> D["Rollback + Trả lỗi 400"]
    C -- Có --> E{"Có mã giảm giá hợp lệ?"}
    E -- Có --> F["Tính giảm giá + tăng used_count + ghi coupon_usages"]
    E -- Không --> G["Tạo Order + OrderItems snapshot + Payment + StatusHistory"]
    F --> G
    G --> H["Trừ stock_quantity từng biến thể + Ghi EXPORT vào inventory_transactions"]
    H --> I["Xóa cart_items + Commit Transaction"]
```

```mermaid
stateDiagram-v2
    [*] --> PENDING
    PENDING --> CONFIRMED: Staff/Admin xác nhận
    PENDING --> CANCELLED: Khách/Staff/Admin hủy (Hoàn kho)
    CONFIRMED --> PROCESSING: Chuẩn bị hàng
    CONFIRMED --> CANCELLED: Khách/Staff/Admin hủy (Hoàn kho)
    PROCESSING --> SHIPPING: Bàn giao vận chuyển
    PROCESSING --> CANCELLED: Staff/Admin hủy (Hoàn kho)
    SHIPPING --> COMPLETED: Giao hàng thành công (COD -> PAID)
```

- **4.9 – 4.10. Thiết kế xác thực, phân quyền và thanh toán:** Mô tả luồng `JWT Access Token (15m)` + `HttpOnly Refresh Cookie (7d)`, Axios queue xử lý đồng thời nhiều request `401`, middleware `authenticate` + `authorize`, và quy trình COD / Mock Payment Gateway.

---

## CHƯƠNG 5. TRIỂN KHAI VÀ XÂY DỰNG CHỨC NĂNG
*(Mỗi mục trình bày theo chuẩn: Mục đích → Giao diện minh họa → Luồng xử lý dữ liệu → Thành phần code Frontend/Backend/DB liên quan → Kết quả thực tế.)*

- **5.1. Môi trường phát triển & Cấu hình:** Node.js v24, npm 11, PostgreSQL 16 (Neon Cloud), tệp `.env.example`, `docker-compose.yml`.
- **5.2. Cấu trúc thư mục dự án:** Liệt kê cây thư mục `furnihome/docs/`, `furnihome/server/src/`, `furnihome/client/src/`, và bộ dữ liệu chuẩn hóa tại `furnihome/server/prisma/` (`schema.prisma`, `seed.ts`, `seed-extra-30.ts`, `seed-expand-catalog.ts`, `sync-verified-images.ts`).
- **5.3. Triển khai giao diện khách hàng (`HomePage.tsx`, `ProductsPage.tsx`, `ProductDetailPage.tsx`):**
  - Truy vấn bộ lọc đa điều kiện kết hợp biến thể trong `productService.listPublic`; hàm `getFilters` đếm tần suất biến thể để sắp xếp `materials` và `colors` giảm dần theo độ phổ biến; `ProductsPage.tsx` giới hạn hiển thị mặc định 6 chất liệu / 8 màu sắc kèm nút *Xem thêm / Thu gọn* (`max-h-44 overflow-y-auto`) giúp sidebar gọn gàng.
  - Tại `ProductDetailPage.tsx`, khi người dùng chuyển đổi mẫu mã biến thể, ảnh hiển thị chính tự động cập nhật theo `variantId` (hoặc thứ tự ảnh tương ứng) cùng giá bán và tồn kho thời gian thực qua TanStack Query.
- **5.4. Triển khai chức năng quản lý tài khoản (`AuthPages.tsx`, `ProfilePage.tsx`, `auth/*`, `users/*`):**
  - Luồng `AuthContext.tsx` khôi phục phiên âm thầm khi tải trang bằng `/auth/refresh`, CRUD sổ địa chỉ đảm bảo duy nhất 1 địa chỉ mặc định trong transaction.
- **5.5. Triển khai chức năng giỏ hàng, yêu thích và đặt hàng (`CartPage.tsx`, `WishlistPage.tsx`, `CheckoutPage.tsx`, `carts/*`, `orders/*`):**
  - Luồng Checkout 3 bước, áp dụng coupon (`FURNI10`, `WELCOME500K`), kiểm tra tồn kho và ghi nhận snapshot đơn hàng.
- **5.6. Triển khai quy trình thanh toán (`CheckoutPage.tsx`, `payments/payment.routes.ts`):**
  - Phân tích trung thực luồng COD (tạo `UNPAID`, tự cập nhật `PAID` khi `COMPLETED`) và luồng Mock Payment Gateway (`MOCK_ONLINE` → Modal quét QR giả lập → `/payments/mock-confirm` cập nhật `payments` và `orders.payment_status`).
- **5.7. Triển khai chức năng quản lý đơn hàng (`OrderDetailPage.tsx`, `StaffOrdersPage.tsx`, `AdminOrdersPage.tsx`):**
  - Timeline 5 bước phía khách hàng, nút hủy đơn hoàn kho, xử lý đơn từng bước ở Staff kèm ghi chú nội bộ.
- **5.8. Triển khai trang quản trị & vận hành (`Staff/*`, `Admin/*`):**
  - Staff Dashboard (đơn mới, tồn kho, đề xuất nhập hàng, 3-pane support ticket, tiếp nhận đổi trả).
  - Admin Dashboard (KPI doanh thu chỉ tính đơn `COMPLETED`, biểu đồ Recharts `AreaChart`/`PieChart`/`BarChart`, form sản phẩm đa biến thể + upload `multer`, cây danh mục, sổ cái biến động kho, coupons, kiểm duyệt đánh giá, duyệt đổi trả/bảo hành, quản lý nhân viên, `activity_logs`).
  - **Cải tiến vận hành & UI/UX:** Chuẩn hóa đồng bộ nền `#F7F4EF`, badge/KPI theo *Earthy Scandinavian Semantic Palette*, khắc phục lỗi vỡ dòng trên bảng đơn hàng bằng `whitespace-nowrap` tại `StatusBadge`, `StaffOrdersPage.tsx`, `StaffDashboardPage.tsx`, `AdminOrdersPage.tsx`, và ẩn mục *Cấu hình cửa hàng* (`/admin/settings`) khỏi `AdminLayout.tsx` & `App.tsx`.
- **5.9. Triển khai các chức năng marketing và SEO:**
  - Nêu rõ những gì **đã làm**: URL slug (`slugify`), bộ sưu tập theo 6 phong cách thiết kế, hệ thống mã giảm giá `coupons` + `coupon_usages`.
  - Nêu rõ hạn chế: `meta description` và Open Graph chưa triển khai trong `client/index.html`.
- **5.10. Triển khai các cơ chế bảo mật:** `helmet`, `cors({ credentials: true })`, `bcryptjs`, HttpOnly Cookie, `validate(zodSchema)`, `authenticate` & `authorize` RBAC, `serializeData` tránh lỗi JSON/rò rỉ stack trace trong `error.middleware.ts`.
- **5.11. Triển khai giao diện responsive:** Phân tích lưới Tailwind (`grid-cols-1 sm:grid-cols-2 lg:grid-cols-4`), drawer bộ lọc mobile ở `ProductsPage`, menu mobile ở `CustomerLayout`; đồng thời nêu hạn chế sidebar cố định ở `StaffLayout` & `AdminLayout`.
- **5.12. Phân tích chuyên sâu các chức năng đặc trưng của đề tài:**
  - *Kiểm tra kích thước phòng (`ProductDetailPage.tsx`):* Phân tích công thức kiểm tra cả 2 hướng xoay `(prodW <= rw && prodD + 60 <= rl) || (prodW <= rl && prodD + 60 <= rw)` và cảnh báo 3 mức độ.
  - *Lọc kích thước `D×R×C` (`ProductsPage.tsx` ↔ `product.service.ts`):* Truy vấn lọc lồng theo từng biến thể (`variants: { some: { widthCm: { lte }, depthCm: { lte }, heightCm: { lte } } }`), kết hợp lọc Chất liệu/Màu sắc sắp xếp theo tần suất.
  - *So sánh sản phẩm (`CompareContext.tsx` + `ComparePage.tsx` + `GET /products/compare`):* Giới hạn tối đa 3 sản phẩm, lưu `sessionStorage`, tự động phát hiện và tô sáng các dòng có giá trị khác biệt bằng `new Set(values).size > 1`; kết hợp bộ dữ liệu 84 sản phẩm (mỗi sản phẩm 3–4 mẫu mã đa kích thước/chất liệu) giúp người mua đối chiếu thực tế ngay trên danh mục.
  - *Gợi ý đồng bộ không gian:* Thuật toán truy vấn sản phẩm khác ID nhưng trùng `styleId` hoặc `categoryId` tại `productService.getDetail`.

---

## CHƯƠNG 6. KIỂM THỬ VÀ ĐÁNH GIÁ KẾT QUẢ
- **6.1. Mục tiêu & 6.2. Phương pháp kiểm thử:**
  - Kiểm thử đơn vị & API tích hợp tự động bằng **Vitest + Supertest** (`server/tests/api.test.ts`).
  - Kiểm thử biên dịch kiểu dữ liệu (`tsc --noEmit` & `vite build`).
  - Kiểm thử kết nối thực tế Neon PostgreSQL (`prisma db push`, `prisma db seed`, `seed-expand-catalog.ts`, `sync-verified-images.ts`).
  - Kiểm thử toàn vẹn dữ liệu & kiểm duyệt trực quan ảnh sản phẩm (`verify-final-images.mjs` + HTTP `HEAD` check 89/89 URL).
  - Kiểm thử thủ công trên trình duyệt *(những ca chưa chạy E2E tự động được ghi rõ "Chưa kiểm chứng" để nhóm thực hiện bổ sung khi quay demo)*.
- **6.3 – 6.11. Bảng kịch bản & Kết quả kiểm thử (trung thực từ kết quả đã chạy):**

| Mã kiểm thử | Chức năng | Dữ liệu đầu vào | Kết quả mong đợi | Kết quả thực tế | Đánh giá |
|---|---|---|---|---|---|
| `TC01` | Serialize dữ liệu DB (`serializeData`) | Object chứa `BigInt(42)`, `Date`, `Decimal(12500000)` | Chuyển sang `"42"`, ISO string, `12500000` không lỗi JSON | Đã chạy qua Vitest (`api.test.ts`): trả đúng kiểu | **Đạt** |
| `TC02` | Máy trạng thái đơn hàng (`isValidOrderTransition`) | `PENDING → CONFIRMED`, `COMPLETED → PROCESSING`, `PENDING → COMPLETED` | Chấp nhận `PENDING → CONFIRMED`; từ chối chuyển ngược hoặc nhảy cóc | Đã chạy qua Vitest (`api.test.ts`): pass toàn bộ | **Đạt** |
| `TC03` | Tính giảm giá Coupon (`computeCouponDiscount`) | `PERCENTAGE 10%` (cap 1tr) trên đơn 15tr; `FIXED_AMOUNT 500k` trên đơn 300k | Trả về `1000000` và `300000` (không vượt quá tổng đơn) | Đã chạy qua Vitest (`api.test.ts`): khớp chính xác | **Đạt** |
| `TC04` | Health Check API | `GET /api/v1/health` | HTTP `200`, `{ success: true, data: { service: "furnihome-api", status: "OK" } }` | Đã chạy qua Supertest & HTTP probe `127.0.0.1:5000` | **Đạt** |
| `TC05` | Chặn truy cập chưa đăng nhập | `GET /api/v1/cart` không có Bearer token | HTTP `401`, `error.code = "UNAUTHORIZED"` | Đã chạy qua Supertest (`api.test.ts`): HTTP `401` | **Đạt** |
| `TC06` | Validate đầu vào đăng nhập | `POST /api/v1/auth/login` với `{ email: "not-an-email", password: "" }` | HTTP `422`, `error.code = "VALIDATION_ERROR"` | Đã chạy qua Supertest (`api.test.ts`): HTTP `422` | **Đạt** |
| `TC07` | Phân quyền RBAC (`CUSTOMER` & `STAFF`) | `CUSTOMER` gọi `/staff/dashboard`, `/admin/dashboard`; `STAFF` gọi `/admin/products` | Tất cả trả HTTP `403 Forbidden` | Đã chạy qua Supertest (`api.test.ts`): HTTP `403` | **Đạt** |
| `TC08` | Nạp schema, mở rộng danh mục & xác thực với Neon DB | `prisma db push`, `seed-expand-catalog.ts`, `sync-verified-images.ts`, `verify-catalog.mjs` | Đồng bộ 29 bảng, `Products=84`, `Variants=293`, `Brands=5`, `Styles=6`, `ProductsUnder3Variants=0`, `LoginSuccess=True` | Đã chạy thực tế trên Neon PostgreSQL + Backend port 5000 | **Đạt** |
| `TC09` | Biên dịch kiểu dữ liệu Frontend & Backend | `tsc --noEmit` (server) & `tsc -b --noEmit` (client) sau các đợt nâng cấp UI/UX và bộ lọc | 0 lỗi TypeScript ở cả 2 phía Client và Server | Đã chạy và thoát mã `0` (`0` errors) | **Đạt** |
| `TC10` | Kiểm chứng toàn vẹn ảnh sản phẩm trên Neon DB | Chạy `verify-final-images.mjs` kiểm tra DB `product_images` + HTTP `HEAD` | 84/84 SP có ≥ 3 ảnh đúng chủ thể, 0 URL sai/lỗi còn sót, 100% HTTP 200 `image/*` | Đã chạy thực tế: `0` SP thiếu ảnh, `0` URL sai, `89/89` HTTP `200` `image/*` | **Đạt** |
| `TC11` | Luồng mua hàng E2E trên UI (Checkout 3 bước, Mock Pay, Staff duyệt đơn) | Thao tác trực tiếp trên trình duyệt tại `http://localhost:5173` | Đặt hàng thành công, tồn kho giảm đúng số lượng, Staff chuyển trạng thái | *Chưa kiểm chứng tự động (cần sinh viên test tay & chụp ảnh)* | **Chưa kiểm chứng** |
| `TC12` | Responsive trên Mobile (`375px`) | Mở Chrome DevTools kiểm tra Storefront, Staff, Admin | Storefront hiển thị tốt; Staff/Admin cần kiểm tra tràn ngang | *Chưa kiểm chứng trực quan trên trình duyệt* | **Chưa kiểm chứng** |

- **6.12. Đánh giá mức độ hoàn thiện theo tiêu chí chấm điểm:** Tổng hợp lại nhận định từ ĐẦU RA 2.

---

## CHƯƠNG 7. KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN
- **7.1 – 7.3. Tổng kết kết quả, chức năng & mục tiêu đã hoàn thiện:** Hoàn thiện full-stack 3 phân hệ đồng bộ hợp đồng API, 29 bảng PostgreSQL với dữ liệu chuẩn hóa gồm **84 sản phẩm, 293 biến thể (3–4 mẫu mã/sản phẩm), 293 hình ảnh đã kiểm duyệt trực quan**, đầy đủ các nghiệp vụ lõi, 5 tính năng đặc trưng nội thất và giao diện *Earthy Scandinavian Semantic Palette* đồng nhất trên cả Customer, Staff và Admin.
- **7.4 – 7.5. Hạn chế còn tồn tại & Nguyên nhân:** Chưa tích hợp cổng thanh toán Sandbox bên ngoài/VietQR; chưa có `<meta name="description">` SEO động; sidebar Staff/Admin chưa responsive thu gọn trên mobile; ảnh sản phẩm mẫu đang liên kết tới nguồn ảnh mở Unsplash & Pexels (đã kiểm duyệt HTTP 200) kết hợp upload cục bộ `multer` thay vì CDN Cloudinary riêng; chưa có UI quên mật khẩu & chưa có test E2E trình duyệt (Playwright/Cypress).
- **7.6. Hướng phát triển trong tương lai:** Tích hợp VNPay/MoMo Sandbox thật; bật Cloudinary cho lưu trữ ảnh; bổ sung `react-helmet-async` cho SEO động và `meta description`; làm responsive sidebar cho Staff/Admin; bổ sung xem trước sản phẩm 3D/AR (`.glb`) và khóa dòng database khi đặt hàng đồng thời cao.
- **7.7. Bài học kinh nghiệm:** Tầm quan trọng của thiết kế API-First (`openapi.yaml`), xử lý giao dịch nguyên tử cho tồn kho nội thất, kiểm duyệt trực quan chất lượng dữ liệu hình ảnh thương mại điện tử và tách biệt phân quyền rõ ràng ngay từ kiến trúc.

---

## TÀI LIỆU THAM KHẢO
*(Chỉ liệt kê các tài liệu công nghệ chính thức tương ứng với các công cụ thực tế đã sử dụng trong dự án)*
1. React Documentation — https://react.dev
2. Vite Documentation — https://vite.dev
3. TypeScript Documentation — https://www.typescriptlang.org/docs
4. Tailwind CSS Documentation — https://tailwindcss.com/docs
5. TanStack Query Documentation — https://tanstack.com/query/latest
6. React Router Documentation — https://reactrouter.com
7. Express.js Documentation — https://expressjs.com
8. Prisma ORM Documentation — https://www.prisma.io/docs
9. PostgreSQL 16 Documentation — https://www.postgresql.org/docs/16
10. OpenAPI Specification 3.0.3 — https://spec.openapis.org/oas/v3.0.3
11. Zod Documentation — https://zod.dev
12. Recharts Documentation — https://recharts.org
13. Vitest & Supertest Documentation — https://vitest.dev

---

## PHỤ LỤC ĐỀ XUẤT
- **Phụ lục A:** Hướng dẫn cài đặt, biến môi trường (`.env.example`), Docker Compose và chạy seed trên Neon PostgreSQL (trích từ `README.md`).
- **Phụ lục B:** Tài khoản Demo (`admin@furnihome.vn`, `staff@furnihome.vn`, `customer@furnihome.vn` / `Password123!`).
- **Phụ lục C:** Danh sách API Endpoints trọng tâm (hoặc trích xuất từ `docs/API_CONTRACT.md`).
- **Phụ lục D:** Một số đoạn mã nguồn tiêu biểu (`order.service.ts` Transaction đặt hàng, `ProductDetailPage.tsx` công thức kiểm tra phòng, `axios.ts` hàng đợi refresh token).

---

# ĐẦU RA 4 – DANH SÁCH HÌNH ẢNH VÀ SƠ ĐỒ CẦN CHUẨN BỊ

## A. Nhóm sơ đồ kỹ thuật (tối đa 5 sơ đồ cốt lõi)
1. **Hình 3.1 – Sơ đồ Use Case tổng quát hệ thống FurniHome** (3 tác nhân: Customer, Staff, Admin).
2. **Hình 4.1 – Sơ đồ kiến trúc tổng thể** (Client React ↔ Express `/api/v1` ↔ Prisma/PostgreSQL Neon).
3. **Hình 4.2 – Sơ đồ thực thể liên kết (ERD) 29 bảng** (xuất từ `schema.prisma` hoặc Mermaid ERD trong `docs-project.md`).
4. **Hình 4.3 – Sơ đồ luồng xử lý đặt hàng & trừ kho trong Transaction** (`createOrder`).
5. **Hình 4.4 – Sơ đồ chuyển trạng thái đơn hàng (`Order State Machine`)**.

## B. Nhóm ảnh chụp giao diện thực tế từ hệ thống đang chạy (`http://localhost:5173`)
- **Giao diện Khách hàng (Chưa đăng nhập):**
  1. *Hình 5.1 – Trang chủ FurniHome* (Hero Banner, Shop-by-Room, Sản phẩm nổi bật).
  2. *Hình 5.2 – Trang danh sách & bộ lọc kích thước sản phẩm* (`/products` hiển thị sidebar lọc `D×S×C cm`, chất liệu, màu sắc, giá).
  3. *Hình 5.3 – Trang chi tiết sản phẩm & Kiểm tra kích thước phòng* (`/products/:slug` hiển thị swatch biến thể và kết quả cảnh báo vừa phòng).
  4. *Hình 5.4 – Bảng so sánh 3 sản phẩm* (`/compare` làm nổi bật thông số khác biệt).
- **Giao diện Khách hàng đã đăng nhập:**
  5. *Hình 5.5 – Trang Đăng nhập / Đăng ký* (`/login` với 3 nút tài khoản demo).
  6. *Hình 5.6 – Giỏ hàng & Quy trình Checkout 3 bước + Mock Payment Gateway* (`/cart`, `/checkout`).
  7. *Hình 5.7 – Trang chi tiết đơn hàng với Timeline 5 bước & Đánh giá sản phẩm* (`/orders/:id`).
- **Giao diện Nhân viên (`Staff`):**
  8. *Hình 5.8 – Staff Dashboard & Quản lý đơn hàng* (`/staff`, `/staff/orders/:id`).
  9. *Hình 5.9 – Tra cứu tồn kho & Trung tâm Support Ticket 3 cột* (`/staff/inventory`, `/staff/support`).
- **Giao diện Quản trị (`Admin`):**
  10. *Hình 5.10 – Admin Dashboard với KPI và biểu đồ Recharts* (`/admin`).
  11. *Hình 5.11 – Form quản lý sản phẩm đa biến thể & Sổ cái biến động kho* (`/admin/products`, `/admin/inventory`).
  12. *Hình 5.12 – Quản lý mã giảm giá & Nhật ký hoạt động* (`/admin/coupons`, `/admin/activity-logs`).
  13. *Hình 6.1 – Giao diện Swagger UI (`/api-docs`) và kết quả chạy Vitest (`8/8 passed`)*.

---

# ĐẦU RA 5 – NHỮNG NỘI DUNG CÒN THIẾU CẦN SINH VIÊN BỔ SUNG

1. **Thông tin hành chính của đồ án (không có trong mã nguồn):** Tên trường, tên khoa/bộ môn, tên học phần, tên giảng viên hướng dẫn, họ tên & MSSV của các thành viên nhóm, ngày bảo vệ.
2. **Phân công công việc nhóm (nếu làm theo nhóm 2 người):** Ai phụ trách Frontend, ai phụ trách Backend/Database, ai kiểm thử & viết báo cáo.
3. **Kết quả kiểm thử thủ công E2E trên trình duyệt:** Chạy thử và ghi nhận kết quả thực tế cho các ca `TC11`, `TC12` (đặt đơn COD, Mock Payment, hủy đơn hoàn kho, Staff duyệt đơn, Admin nhập kho, kiểm tra responsive mobile `375px`).
4. **Ảnh chụp màn hình thực tế từ bản đang chạy:** Chụp 13 ảnh giao diện ở ĐẦU RA 4 để chèn vào Chương 5 và Chương 6 (không dùng ảnh mockup tham khảo trong thư mục `User/Images`, `Staff/Images`, `Admin/Images` để minh họa sản phẩm đã làm).
5. **Hoàn thiện các điểm nhỏ nếu muốn đạt điểm tối đa trước ngày nộp (tùy chọn):**
   - Thêm `<meta name="description" ...>` vào `client/index.html` để đáp ứng trọn vẹn tiêu chí G (SEO).
   - Bổ sung nút menu drawer thu gọn sidebar cho `StaffLayout.tsx` và `AdminLayout.tsx` trên màn hình nhỏ.
