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

## 5. Cấu hình Thanh toán (VNPay Sandbox & MoMo QR)
### Cách đăng ký tài khoản VNPay Sandbox
1. Truy cập [https://sandbox.vnpayment.vn/devreg/](https://sandbox.vnpayment.vn/devreg/).
2. Điền đầy đủ thông tin (Họ tên, Số điện thoại, **Email** và **Website**).
   - *Mẹo:* Nếu gặp lỗi **"Email hoặc website đã được đăng ký"**, hãy đổi ô **Website** sang một tên miền
riêng biệt chưa ai dùng (VD: `https://furnihome-yourname-2026.demo`) — ở môi trường Sandbox, ô này chỉ để định danh,
khi chạy local vẫn redirect về `http://localhost:5173/payment/vnpay-return` bình thường.
3. Nhấn **Đăng ký**, sau đó mở email (kiểm tra cả mục *Spam/Junk*) và bấm liên kết kích hoạt tài khoản.
4. VNPay sẽ gửi email chứa **`vnp_TmnCode`**, **`vnp_HashSecret`** và **`vnp_Url`**. Sao chép các giá trị
### Biến môi trường trong `server/.env`
```env
VNP_TMN_CODE=<ma-terminal-vnpay-sandbox>
VNP_HASH_SECRET=<hash-secret-vnpay-sandbox>
VNP_URL=https://sandbox.vnpaytest.vn/paymentv2/vpcpay.html
VNP_RETURN_URL=http://localhost:5173/payment/vnpay-return
```
> *Lưu ý:* Không commit giá trị thật của `VNP_TMN_CODE` và `VNP_HASH_SECRET` lên repository.

### Tài khoản test trong gmail đăng ký.

### Thanh toán MoMo QR
- Ảnh mã QR được đặt tại `client/public/images/momo-qr.jpg` (đối soát thủ công bởi Staff/Admin tại `/staff/orders/:id`).
---

