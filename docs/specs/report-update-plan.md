# Kế hoạch Cập nhật Báo cáo Đồ án FurniHome (`BÁO CÁO THƯƠNG MẠI ĐIỆN TỬ.docx`)

- **Tệp báo cáo đích:** `D:\Multi-Sport-Tournament-Management\docs\report\BÁO CÁO THƯƠNG MẠI ĐIỆN TỬ.docx`
- **Bản sao lưu:** `D:\Multi-Sport-Tournament-Management\docs\report\BÁO CÁO THƯƠNG MẠI ĐIỆN TỬ.backup.docx`
- **Nguồn đối chiếu sự thật:** Mã nguồn thực tế trong `D:\Furniturehome\client\`, `D:\Furniturehome\server\`, `D:\Furniturehome\docs\DIRECTORY_STRUCTURE.md` và `D:\Furniturehome\docs\system-use-case.drawio`.
- **Thư mục lưu sơ đồ:** `D:\Furniturehome\docs\diagrams\` (bao gồm file nguồn `.drawio` và ảnh `.png` độ phân giải cao).

---

## 1. Bảng phân công công việc cho các Agent

| Mã luồng | Agent phụ trách | Comment liên quan | Nhiệm vụ chi tiết | Đầu ra (Deliverables) | Trạng thái |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **W0** | Coordinator | — | Sao lưu `.docx`, lập bảng kế hoạch tại `docs/specs/`, đối chiếu mã nguồn (`schema.prisma`, `order.service.ts`, `client/src`, `server/src`) | `docs/specs/report-update-plan.md`, bản `.backup.docx` | Hoàn thành |
| **W1** | Agent 1 — Use Case Specs | `#24`, `#27` | Viết lại mục **3.2. Phân tích yêu cầu chức năng** đồng bộ với 4 nhóm / 27 UC / 5 tác nhân trên `Hình 3.1`. Tách bảng gộp mục **3.4** thành **10 bảng đặc tả Use Case riêng biệt** (trọng tâm: `UC02`, `UC04`, `UC05`, `UC06`, `UC08`, `UC11`, `UC12`, `UC13`, `UC18`, `UC23`). | `docs/specs/use-case-sections.json` (dữ liệu chuẩn để chèn vào Word) | Hoàn thành |
| **W2** | Agent 2 — Sơ đồ Kiến trúc | `#31`, `#33`, `#34` | Vẽ 3 sơ đồ bằng Draw.io dựa trên cấu trúc thư mục thực tế: **Hình 4.1** (Kiến trúc tổng thể 3 tầng + Gemini AI), **Hình 4.2a** (Kiến trúc Frontend React/Vite/TS/TanStack Query), **Hình 4.2b** (Kiến trúc Backend Modular Monolith + Layered Express/Prisma). | `system-architecture.drawio/.png`, `frontend-architecture.drawio/.png`, `backend-architecture.drawio/.png` | Hoàn thành |
| **W3** | Agent 3 — Sơ đồ Dữ liệu & Nghiệp vụ | `#22`, `#36`, `#38` | Export **Hình 3.1** PNG từ `docs/system-use-case.drawio`. Vẽ **Hình 4.2** (ERD 29 bảng từ `schema.prisma`) và **Hình 4.3** (UML Sequence Diagram luồng đặt hàng & trừ kho trong `prisma.$transaction` từ `order.service.ts`). | `system-use-case.png`, `erd-29-tables.drawio/.png`, `order-sequence-diagram.drawio/.png` | Hoàn thành |
| **W4** | Agent 4 — Tích hợp DOCX & Kiểm chứng | Tất cả `#22`–`#38` | Chỉnh sửa trực tiếp `BÁO CÁO THƯƠNG MẠI ĐIỆN TỬ.docx` bằng `python-docx`: thay khung trống `Hình 3.1`, `4.1`, `4.3`; chèn sơ đồ FE/BE vào mục `4.2` và ERD vào mục `4.3`; thay mục `3.2` và tách 10 bảng riêng mục `3.4`. Đồng bộ caption, kiểm tra trực quan PNG và mở kiểm tra trên Microsoft Word. | File `.docx` hoàn chỉnh + báo cáo kết quả kiểm chứng | Hoàn thành |

---

## 2. Danh sách 10 Use Case trọng tâm được tách bảng riêng tại Mục 3.4

| Mã UC | Tên Use Case | Tác nhân chính | Ghi chú phạm vi |
| :--- | :--- | :--- | :--- |
| **UC02** | Tìm kiếm & lọc sản phẩm (giá, chất liệu, D×R×C) | Guest, Customer | Bộ lọc đa chiều ngành nội thất |
| **UC04** | Kiểm tra độ vừa phòng (lối đi 60 cm) | Guest, Customer | Tính toán xoay 2 chiều & cảnh báo 3 mức độ |
| **UC05** | So sánh tối đa 3 sản phẩm | Guest, Customer | `CompareContext` + `/compare` |
| **UC06** | Hỏi đáp Chatbot tư vấn AI (chỉ đọc) | Guest, Customer, Google Gemini API | Function Calling chỉ đọc + kiểm soát an toàn |
| **UC08** | Đăng ký / Đăng nhập (JWT + Cookie) | Guest, Customer, Staff, Admin | Access Token + HttpOnly Refresh Cookie + RBAC |
| **UC11** | Quản lý giỏ hàng | Customer | Thêm/sửa/xóa biến thể, kiểm tra tồn kho (`«include»` của `UC13`) |
| **UC12** | Áp mã giảm giá (Coupon) | Customer | Mở rộng `«extend»` cho `UC13`, kiểm tra hạn & điều kiện |
| **UC13** | Đặt hàng & thanh toán (COD / Mock Online) | Customer | Giao dịch nguyên tử `prisma.$transaction`, trừ kho & ghi sổ cái |
| **UC18** | Xử lý trạng thái đơn & ghi chú nội bộ | Staff, Admin | Tuân thủ Order State Machine & hoàn kho khi hủy |
| **UC23** | Quản lý nhập/xuất/kiểm kê & duyệt nhập hàng | Admin (nhận đề xuất từ Staff `UC19`) | Cập nhật `stock_quantity` & truy vết `stock_before/after` |

---

## 3. Quy ước kiểm soát chất lượng
1. Mọi sơ đồ `.drawio` phải validate XML hợp lệ, export PNG độ phân giải cao (`--scale 2`) bằng `draw.io.exe` trên máy và kiểm tra trực quan không chồng chữ/cắt nhãn trước khi chèn vào `.docx`.
2. Mọi nội dung kỹ thuật (tên bảng, enum trạng thái, API endpoint, middleware, module) phải đối chiếu trực tiếp từ mã nguồn `D:\Furniturehome\`.
3. Giữ nguyên khung `Hình 4.4` (Order State Machine) theo đúng xác nhận của người dùng.
4. Giữ nguyên style, font chữ, lề trang và cấu trúc heading hiện có của báo cáo Word.
