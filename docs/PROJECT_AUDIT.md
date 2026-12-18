# PROJECT AUDIT – FURNIHOME

## 1. Thông tin môi trường & Workspace
- **Thư mục gốc workspace:** `d:\HK1 2026-2027\web bán đồ nội thất và trang trí\thông tin`
- **Thư mục triển khai code:** `furnihome/` (`client/`, `server/`, `docs/`) để giữ nguyên vẹn tài liệu và ảnh tham khảo gốc trong `Admin/`, `Staff/`, `User/`, `project/`.
- **Công cụ hệ thống đã kiểm tra:**
  - Node.js: `v24.19.0`
  - npm: `11.17.0`
  - Git: `2.56.0.windows.4` (workspace chưa khởi tạo `.git`)
  - Docker: `29.8.1`
  - `psql` CLI: Không có sẵn trong `PATH` → cung cấp `docker-compose.yml` (PostgreSQL 16 Alpine) và hướng dẫn cấu hình `DATABASE_URL` cho local Docker hoặc cloud PostgreSQL (Neon/Supabase).

## 2. Tài liệu đã đọc và phân tích đầy đủ
1. `project/Docs/docs-project.md` — Kiến trúc hệ thống Modular Monolith + Layered Architecture, ERD 27 bảng, chuẩn REST API `/api/v1`, quy trình đặt hàng & tồn kho trong transaction, phân quyền RBAC.
2. `User/Docs/business-user.md` — Nghiệp vụ B2C ngành nội thất, định hướng UI/UX Scandinavian Minimalist, 7 màn hình chính và các tính năng đặc thù (lọc theo không gian, lọc kích thước D×R×C, kiểm tra kích thước phòng, so sánh 3 sản phẩm, gợi ý đồng bộ không gian).
3. `Staff/Docs/business-staff.md` — Nghiệp vụ Nhân viên: Dashboard công việc, xử lý đơn hàng theo đúng state machine, tra cứu tồn kho & gửi yêu cầu nhập hàng, ticket hỗ trợ, tiếp nhận đổi trả.
4. `Admin/Docs/business-admin.md` — Nghiệp vụ Quản trị viên: Dashboard KPI & báo cáo doanh thu, CRUD sản phẩm đa biến thể, danh mục đa cấp, thương hiệu, phong cách, quản lý kho & lịch sử biến động, mã giảm giá, kiểm duyệt đánh giá, duyệt đổi trả/bảo hành, nhân viên/khách hàng, cấu hình cửa hàng và nhật ký hoạt động.

## 3. Hình ảnh UX/UI đã kiểm tra trực tiếp (23/23 ảnh)
- **Customer (`User/Images/` - 8 ảnh):**
  - `094539.png`: Hero banner editorial, tiêu đề serif kết hợp sans, mini-card sản phẩm nổi bật.
  - `094624.png`: Trang danh sách sản phẩm với pill filter ngang, card sạch, nút yêu thích nổi góc phải, badge giảm giá, sao đánh giá, phân trang + newsletter tối giản.
  - `103240.png`: Trang chi tiết sản phẩm 2 cột, gallery ảnh + thumbnail, swatch màu, pill size, stepper số lượng, cam kết bảo hành/giao lắp, tabs thông số, phân bố đánh giá sao, sản phẩm liên quan.
  - `103323.png`: Bảng so sánh 3 sản phẩm trực quan theo ảnh, chất liệu gỗ, chất liệu bọc, kích thước chi tiết, giá.
  - `103346.png`: Giỏ hàng tối giản & form checkout chia khu vực địa chỉ + tóm tắt đơn hàng bên phải.
  - `103403.png`: Customer portal quản lý đơn hàng (lọc trạng thái, ngày, tìm mã đơn, xem chi tiết).
  - `103429.png`: Khu vực "Shop by Room" dạng bento grid theo không gian (Living Room, Bedroom, Dining Room, Bathroom).
  - `103447.png`: Ảnh không gian phòng khách thực tế tông trung tính ấm áp, ánh sáng tự nhiên.
- **Staff (`Staff/Images/` - 4 ảnh):**
  - `103613.png`: Dashboard đơn hàng trực tiếp với 3 thẻ KPI nổi bật và bảng đơn gần đây rõ trạng thái.
  - `103629.png`: Bảng quản lý đơn nâng cao với tabs trạng thái (`All`, `Pending`, `Returns`), thanh lọc đa chiều và nút thao tác nhanh.
  - `103650.png`: Quản lý biến thể sản phẩm & tồn kho nhóm theo sản phẩm cha, cảnh báo hàng sắp hết.
  - `103708.png`: Giao diện 3 cột xử lý ticket hỗ trợ khách hàng (danh sách ticket, luồng hội thoại, metadata bên phải).
- **Admin (`Admin/Images/` - 11 ảnh):**
  - `103808.png`, `104021.png`, `104132.png`, `104156.png`: Modern SaaS Dashboard với sidebar tối (`#141918`) hoặc sáng thanh lịch, thẻ KPI màu pastel, biểu đồ doanh thu đường/cột, biểu đồ tròn trạng thái, danh sách top bán chạy & đơn hàng gần đây.
  - `103827.png`, `104144.png`: Bảng quản lý sản phẩm có swatch màu sắc, phân loại tags, SKU, đánh giá và thanh hành động hàng loạt.
  - `103845.png`: Cây danh mục phân cấp cha-con (2-3 cấp) với trạng thái active/inactive.
  - `103900.png`: Quản lý vai trò và người dùng với thẻ tóm tắt và bảng phân quyền.
  - `103919.png`: Quản lý đơn hàng theo filter tabs và trạng thái màu sắc rõ ràng.
  - `103942.png`: Sổ cái biến động tồn kho hiển thị `Stock Before`, `Quantity Change`, `Stock After`, người thực hiện và lý do.
  - `104001.png`: Lưới thẻ mã giảm giá (Coupons) trực quan với toggle bật/tắt, tiến độ sử dụng và hạn áp dụng.

## 4. Các module cần triển khai
- **Database (PostgreSQL + Prisma):** Đầy đủ **27 bảng** trong ERD gốc (`roles`, `users`, `employees`, `addresses`, `categories`, `brands`, `styles`, `products`, `product_variants`, `product_images`, `product_styles`, `carts`, `cart_items`, `wishlists`, `wishlist_items`, `orders`, `order_items`, `payments`, `order_status_history`, `inventory_transactions`, `coupons`, `coupon_usages`, `reviews`, `support_tickets`, `return_requests`, `warranty_requests`, `activity_logs`) + 2 bảng bổ trợ nghiệp vụ được mô tả trong tài liệu (`inventory_requests` cho yêu cầu nhập hàng của Staff gửi Admin, `store_settings` cho cấu hình cửa hàng/banner trang chủ của Admin) và cột `min_stock_level` trên `product_variants`.
- **Backend (`/api/v1`):** Modular Monolith (`routes → controller → service → repository → validation`) với OpenAPI 3.0.3 + Swagger UI.
- **Frontend (React + Vite + TS + Tailwind + TanStack Query):**
  - Customer Website (15 màn hình + tính năng đặc thù nội thất).
  - Staff Dashboard (Dashboard, Đơn hàng, Kho & Yêu cầu nhập hàng, Hỗ trợ ticket, Đổi trả).
  - Admin Dashboard (Dashboard KPI & Recharts, Sản phẩm & Biến thể, Danh mục/Thương hiệu/Phong cách, Đơn hàng, Kho & Lịch sử giao dịch, Mã giảm giá, Đánh giá, Đổi trả & Bảo hành, Khách hàng & Nhân viên, Báo cáo, Cấu hình cửa hàng, Nhật ký hoạt động).

## 5. Vấn đề kỹ thuật & giải pháp thực tế
1. **Thanh toán trực tuyến:** Triển khai **COD** và **Mock Payment Gateway** (tạo giao dịch mô phỏng + xác nhận thanh toán cập nhật bảng `payments` và `orders.payment_status`), không giả lập tích hợp VNPay/MoMo thật khi chưa có khóa sandbox/merchant.
2. **Lưu trữ hình ảnh:** Cấu hình upload `multer` lưu trực tiếp trên server (`/uploads`) để chạy offline/local ổn định, đồng thời sẵn cấu trúc biến môi trường Cloudinary trong `.env.example`.
3. **PostgreSQL BigInt & Prisma Decimal:** Chuẩn hóa serializer trung tâm trong `ApiResponse.ts` để chuyển `BigInt` và `Decimal` sang kiểu JSON an toàn, nhất quán với `openapi.yaml`.
4. **Đồng bộ hợp đồng API:** `docs/openapi.yaml` là Single Source of Truth, sinh TypeScript types cho Frontend bằng `openapi-typescript`.
