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

