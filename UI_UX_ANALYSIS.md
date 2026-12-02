# UI/UX ANALYSIS – FURNIHOME

Tài liệu phân tích tổng hợp từ 23 ảnh tham khảo trong `User/Images`, `Staff/Images`, `Admin/Images` và 4 tài liệu đặc tả nghiệp vụ.

---

## 1. Bố cục từng nhóm giao diện

### A. Customer Website (B2C Storefront)
- **Trang chủ (`HomePage`):**
  - Sticky Header tối giản: Logo serif/wordmark bên trái, điều hướng chính ở giữa (`Sản phẩm`, `Phòng & Không gian`, `Bộ sưu tập`, `So sánh`, `Hỗ trợ`), công cụ tìm kiếm + tài khoản + yêu thích + giỏ hàng bên phải.
  - Hero Section 2 lớp/split hoặc toàn màn hình: nền ảnh không gian nội thất ấm áp, tiêu đề lớn mang tính biên tập (editorial), mô tả ngắn, nút CTA chính màu Olive, phía dưới đặt các mini-card sản phẩm nổi bật (`Featured Pieces`).
  - Bento Grid "Mua sắm theo không gian" (`Shop by Room`): 1 ô lớn bên trái (Phòng khách) + 3 ô bên phải (Phòng ngủ, Phòng ăn, Góc làm việc) với badge pill bo tròn ở góc dưới.
  - Grid Sản phẩm nổi bật & Bán chạy (4 cột desktop, 2 cột tablet, 1–2 cột mobile).
  - Bộ sưu tập theo Phong cách (`Scandinavian`, `Japandi`, `Minimalism`, `Modern`).
  - Khối Newsletter nền tối ấm (`#24221F` / `#333A32`) phía trên Footer 4 cột màu sáng.
- **Danh sách sản phẩm (`ProductsPage`):**
  - Breadcrumb + Tiêu đề danh mục + số kết quả.
  - Thanh lọc nhanh dạng pill ở trên + bộ lọc chi tiết mở rộng bên trái (Không gian/Danh mục, Khoảng giá, Phong cách, Chất liệu, Màu sắc, Thương hiệu, **Kích thước tối đa Dài × Rộng × Cao (cm)**) + nút sắp xếp & chuyển chế độ Grid/List.
  - Thanh bộ lọc đang chọn (active filter chips) kèm nút "Xóa bộ lọc".
- **Chi tiết sản phẩm (`ProductDetailPage`):**
  - Bố cục 2 cột (tỉ lệ 55/45): Bên trái là ảnh chính lớn bo góc mềm (có badge `Mới`/`Giảm giá`, nút tim yêu thích) và dải thumbnail bên dưới (click đổi ảnh + nút zoom). Bên phải là breadcrumb danh mục, tên sản phẩm, đánh giá sao, giá bán/giá gốc, chọn màu sắc bằng **swatch tròn có viền active**, chọn kích thước/phiên bản bằng pill, stepper số lượng + nút `Thêm vào giỏ hàng` + `Thêm vào so sánh`, danh sách cam kết (gỗ tự nhiên, bảo hành, giao lắp).
  - Phía dưới: Tabs thông tin (`Mô tả`, `Thông số & Kích thước`, `Chất liệu & Bảo quản`, `Vận chuyển & Bảo hành`), **Module Kiểm tra kích thước phòng** (nhập dài × rộng phòng → cảnh báo vừa hay chật, gợi ý chừa lối đi 60cm), Đánh giá khách hàng (tổng quan phân bố 1–5 sao + danh sách review có ảnh + form gửi review cho người đã mua), và Khối **Gợi ý đồng bộ không gian**.
- **So sánh sản phẩm (`ComparePage`):**
  - Bảng so sánh tối đa 3 cột sản phẩm theo tiêu chí: Ảnh, Giá, Chất liệu, Màu sắc, Kích thước (`Rộng × Cao × Sâu cm`), Phong cách, Bảo hành, Đánh giá — tự động highlight các dòng có thông số khác biệt.
  - Thanh so sánh nổi cố định ở đáy màn hình khi người dùng chọn ≥ 1 sản phẩm ở bất kỳ trang nào.
- **Giỏ hàng & Thanh toán (`CartPage`, `CheckoutPage`):**
  - Bố cục 2 cột: Danh sách sản phẩm/form 3 bước bên trái (1. Người nhận & Sổ địa chỉ, 2. Giao hàng & Lắp đặt, 3. Mã giảm giá & Phương thức thanh toán COD / Mock Gateway), Tóm tắt đơn hàng sticky bên phải.
- **Tài khoản & Theo dõi đơn (`ProfilePage`, `OrdersPage`, `OrderDetailPage`):**
  - Portal gọn gàng với tabs: Hồ sơ, Địa chỉ giao hàng, Đơn hàng của tôi (lọc trạng thái + tìm mã đơn), Yêu thích, Yêu cầu Hỗ trợ/Đổi trả/Bảo hành.
  - Chi tiết đơn hàng hiển thị **Timeline 5 bước** trực quan (`Chờ xác nhận → Đã xác nhận → Đang chuẩn bị → Đang giao → Hoàn thành`).

### B. Staff Dashboard (Operational UI)
- **Layout 2 vùng:** Sidebar trắng cố định bên trái (240px) + vùng làm việc nền xám nhạt (`#F8FAFC`) bên phải.
- **Dashboard công việc:** 4–6 thẻ KPI tổng quan (Đơn mới, Chờ xác nhận, Đang chuẩn bị, Đang giao, Yêu cầu đổi trả, Hàng sắp hết) + danh sách việc cần xử lý ngay.
- **Quản lý đơn hàng:** Thanh tabs trạng thái kèm số lượng đếm, ô tìm kiếm nhanh theo mã đơn/tên/SĐT, bảng đơn hàng mật độ hợp lý, nút thao tác nhanh chuyển trạng thái hợp lệ.
- **Tra cứu tồn kho:** Bảng tồn kho chi tiết tới từng SKU/biến thể, badge trạng thái (`Còn hàng`, `Sắp hết`, `Hết hàng`), nút "Yêu cầu nhập hàng" gửi Admin.
- **Trung tâm hỗ trợ (`SupportPage`):** Bố cục 3 cột giống `Screenshot 103708.png`: Danh sách ticket (trái) – Nội dung hội thoại & phản hồi (giữa) – Thông tin khách hàng, đơn hàng liên quan, trạng thái (phải).

### C. Admin Dashboard (SaaS Management UI)
- **Layout SaaS chuyên nghiệp:** Sidebar tối sâu (`#141918`) lấy cảm hứng từ `103808.png` và `104132.png` với mục đang chọn nổi bật màu Olive/Emerald (`#333A32` / `#2E5A44` / `#10B981`), Topbar có thanh tìm kiếm và thông tin tài khoản Admin.
- **Dashboard:** Hàng trên 4 thẻ KPI bo góc mềm với tông pastel nhẹ & phần trăm thay đổi; hàng giữa Biểu đồ doanh thu (`AreaChart`/`BarChart` Recharts) 2/3 chiều rộng + Trạng thái đơn hàng / Tồn kho (`PieChart` donut) 1/3 chiều rộng; hàng dưới Top sản phẩm bán chạy & Đơn hàng gần đây.
- **Quản lý sản phẩm & danh mục:** Bảng sản phẩm hiển thị ảnh thu nhỏ, danh mục, các chấm màu biến thể, SKU, giá, tồn kho; trang Danh mục hiển thị cấu trúc cây cha–con thụt lề rõ ràng (`103845.png`).
- **Quản lý kho & Khuyến mãi:** Bảng lịch sử kho có 3 cột số học rõ ràng (`Trước → Thay đổi → Sau`), lý do, người thực hiện (`103942.png`); trang Coupon dùng grid card 3 cột có nút bật/tắt trạng thái và tiến độ lượt dùng (`104001.png`).

---

## 2. Hệ thống màu sắc (Color System)

### Customer Website (Scandinavian Palette theo tài liệu)
| Token | Hex | Vai trò |
| :--- | :--- | :--- |
| `ivory` | `#F7F4EF` | Nền trang chính ấm áp |
| `beige` | `#E8DED0` | Nền phụ, card nổi bật, đường viền nhẹ |
| `wood` | `#B69A7B` | Điểm nhấn gỗ ấm, badge thương hiệu, icon phụ |
| `brown` | `#76624F` | Văn bản phụ, tiêu đề nhỏ, hover link |
| `olive` | `#333A32` | Màu nhấn chính (Primary CTA, nút active, header dark band) |
| `white` | `#FFFFFF` | Nền card sản phẩm, modal, input |
| `ink` | `#1F241E` | Văn bản chính có độ tương phản cao |
| `muted` | `#6E685F` | Văn bản mô tả phụ |

### Staff & Admin Dashboard (SaaS Functional Palette)
- **Staff:** Nền `#F8FAFC`, bề mặt `#FFFFFF`, viền `#E2E8F0`, màu nhấn chính `#333A32` (Olive) kết hợp màu trạng thái ngữ nghĩa (Amber cho Pending, Blue cho Processing/Shipping, Emerald cho Completed, Rose cho Cancelled/Out-of-stock).
- **Admin:** Sidebar `#141918`, chữ sidebar `#E5E7EB`, mục active `#2D4739` / `#3F624D`, nền nội dung `#F5F6F4`, bề mặt card `#FFFFFF`, biểu đồ sử dụng dải màu đồng bộ (`#333A32`, `#B69A7B`, `#4A7C59`, `#D97706`, `#DC2626`).

---

## 3. Typography và phân cấp tiêu đề
- **Font hiển thị (Editorial Display):** `Playfair Display` (hỗ trợ đầy đủ tiếng Việt) dùng cho Hero Headline, tên thương hiệu `FURNIHOME`, tiêu đề bộ sưu tập lớn ở Customer Website.
- **Font giao diện (UI & Body):** `Be Vietnam Pro` (hoặc `Inter` fallback) cho toàn bộ thân bài, nút bấm, bảng giá, kích thước, form và toàn bộ Dashboard Staff/Admin.
- **Phân cấp:**
  - `H1 Hero`: `text-4xl md:text-6xl font-serif tracking-tight leading-[1.1]`
  - `H2 Section`: `text-2xl md:text-3xl font-serif text-ink`
  - `H3 Card / Panel`: `text-base md:text-lg font-medium`
  - `Meta / Label`: `text-xs uppercase tracking-wider text-brown`
  - Số tiền & số liệu thống kê dùng `tabular-nums` để căn thẳng hàng trong bảng và giá tiền.

---

## 4. Khoảng cách, kích thước và chia layout
- **Customer container:** `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`. Khoảng trống giữa các section lớn `py-14 md:py-20` tạo cảm giác thoáng kiểu tạp chí nội thất.
- **Product Card:** Tỉ lệ ảnh vuông `aspect-square` hoặc `aspect-[4/3]` bo góc `rounded-2xl`, khoảng cách lưới `gap-6`.
- **Dashboard container:** Sidebar `w-64` trên desktop (thu gọn thành drawer trên mobile/tablet), padding vùng nội dung `p-6`, lưới thẻ KPI `grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5`.

---

## 5. Sidebar, Header và Navigation
- **Customer Header:** Chiều cao `h-20`, nền `ivory/90 backdrop-blur-md`, có mega/dropdown nhanh cho danh mục phòng, thanh search trượt/inline, badge đếm trực tiếp số lượng Yêu thích & Giỏ hàng.
- **Staff Sidebar:** Sáng, tối giản, nhóm theo công việc trực tiếp (`Tổng quan`, `Đơn hàng`, `Kho hàng`, `Hỗ trợ`, `Đổi trả`, `Hồ sơ`).
- **Admin Sidebar:** Tối màu phân nhóm rõ ràng (`TỔNG QUAN`, `SẢN PHẨM`, `KINH DOANH`, `NGƯỜI DÙNG`, `CHĂM SÓC KHÁCH HÀNG`, `HỆ THỐNG`).

---

## 6. Component dùng chung (Shared Component Library)
- `Button` (variants: `primary`, `secondary`, `outline`, `ghost`, `danger`; states: `loading`, `disabled`).
- `Input`, `Select`, `Textarea`, `FormField` tích hợp lỗi Zod / React Hook Form.
- `Modal`, `Drawer`, `ConfirmDialog`.
- `DataTable`, `Pagination`.
- `StatusBadge` ánh xạ 1-1 với enum Backend (Đơn hàng, Thanh toán, Tồn kho, Ticket, Đổi trả/Bảo hành).
- `ProductCard` (ảnh, wishlist toggle, compare toggle, rating, giá gốc/giá bán, màu sắc swatch preview).
- `Skeleton`, `EmptyState`, `ErrorState`.

---

## 7. Đặc điểm thiết kế nổi bật cần giữ lại
1. Phong cách editorial nhẹ nhàng ở Customer: ảnh không gian thật chiếm ưu thế, card ít chữ, nút bấm bo góc mềm (`rounded-full` hoặc `rounded-xl`).
2. Shop-by-Room bento grid giúp khách tìm đồ theo căn phòng thay vì nhớ tên kỹ thuật.
3. Chọn biến thể trực quan bằng swatch màu và kích thước trên trang chi tiết.
4. Giao diện Staff tập trung xử lý nhanh trên bảng; giao diện Admin phân cấp rõ KPI → Biểu đồ → Bảng chi tiết.

---

## 8. Điểm nâng cấp trải nghiệm áp dụng cho FurniHome
1. **Kiểm tra kích thước phòng trực tiếp trên trang chi tiết sản phẩm:** Giải quyết nỗi lo lớn nhất khi mua nội thất online mà không cần 3D/AR nặng nề.
2. **Thanh so sánh nổi toàn cục:** Khách có thể tick so sánh ngay từ Trang chủ hoặc Trang danh sách, sau đó mở bảng so sánh 3 món bất cứ lúc nào.
3. **Đồng bộ tiền tệ VND & Đơn vị cm:** Chuẩn hóa hiển thị `12.500.000 ₫` và `260 × 90 × 85 cm` thay cho USD/EUR trong ảnh mẫu nước ngoài.
4. **Phân quyền UX an toàn:** Ẩn/bảo vệ route theo role (`RoleRoute`), Staff không thấy form sửa giá hay cài đặt hệ thống của Admin.
