# Cấu trúc thư mục Backend & Frontend — FurniHome

Tài liệu này mô tả cây thư mục đến cấp 2 của hai phân hệ **Backend (`server/`)** và **Frontend (`client/`)** (loại trừ `node_modules/`, `dist/` và các tệp sinh tự động khi build).

---

## 1. Backend (`server/`)

Kiến trúc **Modular Monolith** kết hợp **Layered Architecture** (`routes → middlewares → controller → service → Prisma ORM → PostgreSQL`).

```text
server/
├── prisma/
│   ├── schema.prisma                # Lược đồ CSDL PostgreSQL (Prisma ORM)
│   └── seed.ts                      # Dữ liệu mẫu (Admin, Staff, Customer, sản phẩm...)
├── src/
│   ├── config/                      # Cấu hình database, biến môi trường, Swagger UI
│   ├── constants/                   # Các hằng số & enum dùng chung
│   ├── middlewares/                 # Auth, RBAC, validate (Zod), upload (Multer), error
│   ├── modules/                     # Các module nghiệp vụ (auth, products, orders, inventory...)
│   ├── types/                       # Mở rộng kiểu TypeScript cho Express
│   ├── utils/                       # Tiện ích (ApiError, ApiResponse, jwt, password, logger...)
│   ├── app.ts                       # Cấu hình Express app, middlewares & mount routes
│   └── server.ts                    # Điểm khởi chạy HTTP server
├── tests/
│   └── api.test.ts                  # Bộ kiểm thử API (Vitest + Supertest)
├── uploads/
│   └── .gitkeep                     # Thư mục lưu tệp ảnh upload cục bộ
├── .env.example                     # Biến môi trường mẫu cho Backend
├── package.json
├── package-lock.json
└── tsconfig.json
```

---

## 2. Frontend (`client/`)

Ứng dụng **React 18 + Vite + TypeScript + Tailwind CSS**, tách biệt giao diện cho 3 vai trò: **Customer**, **Staff** và **Admin**.

```text
client/
├── src/
│   ├── components/                  # Component dùng chung, layout (Customer/Staff/Admin), ProductCard
│   ├── contexts/                    # React Context (AuthContext, CompareContext)
│   ├── features/                    # Hook/hàm gọi API theo nghiệp vụ
│   ├── lib/                         # Cấu hình Axios, endpoints, OpenAPI types & tiện ích
│   ├── pages/                       # Các trang giao diện (auth, customer, staff, admin)
│   ├── routes/                      # Bảo vệ route theo trạng thái đăng nhập & vai trò
│   ├── App.tsx                      # Khai báo định tuyến tổng thể
│   ├── index.css                    # Cấu hình Tailwind CSS & style toàn cục
│   ├── main.tsx                     # Điểm khởi chạy React DOM
│   └── vite-env.d.ts                # Khai báo type cho Vite
├── .env.example                     # Biến môi trường mẫu cho Frontend
├── index.html                       # Tệp HTML gốc
├── package.json
├── package-lock.json
├── postcss.config.js
├── tailwind.config.js
├── tsconfig.json
└── vite.config.ts
```

---

## 3. Sơ đồ ERD cơ sở dữ liệu (29 bảng)

Được trích xuất trực tiếp từ `server/prisma/schema.prisma` (PostgreSQL).

```mermaid
erDiagram
    %% NHÓM 1: NGƯỜI DÙNG & PHÂN QUYỀN
    roles {
        BigInt id PK
        VarChar name UK
        VarChar description
        Timestamptz created_at
    }
    users {
        BigInt id PK
        BigInt role_id FK
        VarChar full_name
        VarChar email UK
        VarChar password_hash
        VarChar phone
        Text avatar
        VarChar status
        Timestamptz email_verified_at
        VarChar reset_token
        Timestamptz reset_token_expiry
        Timestamptz created_at
        Timestamptz updated_at
    }
    employees {
        BigInt id PK
        BigInt user_id FK, UK
        VarChar employee_code UK
        VarChar position
        Date hire_date
        VarChar status
    }
    addresses {
        BigInt id PK
        BigInt user_id FK
        VarChar recipient_name
        VarChar phone
        VarChar province
        VarChar district
        VarChar ward
        Text street_address
        Boolean is_default
        Timestamptz created_at
    }

    %% NHÓM 2: SẢN PHẨM NỘI THẤT
    categories {
        BigInt id PK
        BigInt parent_id FK
        VarChar name
        VarChar slug UK
        Text description
        Text image
        Boolean is_active
        Timestamptz created_at
    }
    brands {
        BigInt id PK
        VarChar name UK
        VarChar slug UK
        Text logo
        Text description
        Boolean is_active
    }
    styles {
        BigInt id PK
        VarChar name UK
        VarChar slug UK
        Text description
        Text image
    }
    products {
        BigInt id PK
        BigInt category_id FK
        BigInt brand_id FK
        VarChar name
        VarChar slug UK
        Text description
        JsonB specifications
        Int warranty_months
        VarChar status
        Boolean is_featured
        Timestamptz created_at
        Timestamptz updated_at
    }
    product_variants {
        BigInt id PK
        BigInt product_id FK
        VarChar sku UK
        VarChar color
        VarChar color_hex
        VarChar material
        Decimal width_cm
        Decimal height_cm
        Decimal depth_cm
        Decimal price
        Decimal original_price
        Int stock_quantity
        Int min_stock_level
        Boolean is_active
        Timestamptz created_at
    }
    product_images {
        BigInt id PK
        BigInt product_id FK
        BigInt variant_id FK
        Text image_url
        Boolean is_primary
        Int sort_order
    }
    product_styles {
        BigInt product_id PK, FK
        BigInt style_id PK, FK
    }

    %% NHÓM 3: GIỎ HÀNG & YÊU THÍCH
    carts {
        BigInt id PK
        BigInt user_id FK, UK
        VarChar status
        Timestamptz created_at
        Timestamptz updated_at
    }
    cart_items {
        BigInt id PK
        BigInt cart_id FK
        BigInt variant_id FK
        Int quantity
        Timestamptz created_at
    }
    wishlists {
        BigInt id PK
        BigInt user_id FK, UK
        Timestamptz created_at
    }
    wishlist_items {
        BigInt id PK
        BigInt wishlist_id FK
        BigInt product_id FK
        Timestamptz created_at
    }

    %% NHÓM 4: ĐƠN HÀNG & THANH TOÁN
    orders {
        BigInt id PK
        VarChar order_code UK
        BigInt user_id FK
        BigInt address_id FK
        BigInt coupon_id FK
        BigInt processed_by FK
        Decimal subtotal
        Decimal discount_amount
        Decimal shipping_fee
        Decimal total_amount
        VarChar payment_method
        VarChar payment_status
        VarChar order_status
        VarChar shipping_recipient
        VarChar shipping_phone
        Text shipping_address
        Text note
        Text internal_note
        Timestamptz created_at
        Timestamptz updated_at
    }
    order_items {
        BigInt id PK
        BigInt order_id FK
        BigInt variant_id FK
        VarChar product_name
        VarChar sku
        Text variant_description
        Text image_url
        Decimal unit_price
        Int quantity
        Decimal subtotal
    }
    payments {
        BigInt id PK
        BigInt order_id FK
        VarChar payment_method
        VarChar transaction_code
        Decimal amount
        VarChar status
        Timestamptz paid_at
        Timestamptz created_at
    }
    order_status_history {
        BigInt id PK
        BigInt order_id FK
        BigInt changed_by FK
        VarChar old_status
        VarChar new_status
        Text note
        Timestamptz created_at
    }

    %% NHÓM 5: KHO HÀNG
    inventory_transactions {
        BigInt id PK
        BigInt variant_id FK
        BigInt user_id FK
        VarChar transaction_type
        Int quantity
        Int stock_before
        Int stock_after
        VarChar reference_type
        BigInt reference_id
        Text reason
        Timestamptz created_at
    }
    inventory_requests {
        BigInt id PK
        BigInt variant_id FK
        BigInt requested_by FK
        BigInt reviewed_by FK
        Int requested_qty
        Text reason
        VarChar status
        Text admin_note
        Timestamptz created_at
        Timestamptz updated_at
    }

    %% NHÓM 6: KHUYẾN MÃI
    coupons {
        BigInt id PK
        VarChar code UK
        VarChar discount_type
        Decimal discount_value
        Decimal min_order_amount
        Decimal max_discount
        Int usage_limit
        Int used_count
        Timestamptz start_at
        Timestamptz end_at
        Boolean is_active
    }
    coupon_usages {
        BigInt id PK
        BigInt coupon_id FK
        BigInt user_id FK
        BigInt order_id FK
        Decimal discount_amount
        Timestamptz used_at
    }

    %% NHÓM 7: ĐÁNH GIÁ SẢN PHẨM
    reviews {
        BigInt id PK
        BigInt user_id FK
        BigInt product_id FK
        BigInt order_item_id FK, UK
        SmallInt rating
        Text comment
        Text image_url
        VarChar status
        Timestamptz created_at
    }

    %% NHÓM 8: HỖ TRỢ, ĐỔI TRẢ, BẢO HÀNH & LOGS
    support_tickets {
        BigInt id PK
        BigInt customer_id FK
        BigInt assigned_staff_id FK
        BigInt order_id FK
        VarChar category
        VarChar subject
        Text message
        Text staff_reply
        VarChar status
        Timestamptz created_at
        Timestamptz updated_at
    }
    return_requests {
        BigInt id PK
        BigInt order_id FK
        BigInt customer_id FK
        BigInt approved_by FK
        Text reason
        Text evidence_image
        VarChar status
        Text resolution_note
        Timestamptz created_at
        Timestamptz updated_at
    }
    warranty_requests {
        BigInt id PK
        BigInt order_item_id FK
        BigInt handled_by FK
        Text reason
        VarChar status
        Text resolution_note
        Timestamptz created_at
        Timestamptz updated_at
    }
    activity_logs {
        BigInt id PK
        BigInt user_id FK
        VarChar action
        VarChar entity_type
        BigInt entity_id
        JsonB old_data
        JsonB new_data
        VarChar ip_address
        Timestamptz created_at
    }
    store_settings {
        BigInt id PK
        VarChar store_name
        VarChar tagline
        VarChar contact_email
        VarChar contact_phone
        Text store_address
        VarChar hero_title
        Text hero_subtitle
        Text hero_image_url
        Text shipping_policy
        Text return_policy
        Text warranty_policy
        Timestamptz updated_at
    }

    %% QUAN HỆ (RELATIONSHIPS)
    roles ||--o{ users : "has"
    users ||--o| employees : "has"
    users ||--o{ addresses : "owns"
    users ||--o| carts : "owns"
    users ||--o| wishlists : "owns"
    users ||--o{ orders : "places"
    users |o--o{ orders : "processes"
    users ||--o{ order_status_history : "changes"
    users ||--o{ inventory_transactions : "performs"
    users ||--o{ inventory_requests : "requests"
    users |o--o{ inventory_requests : "reviews"
    users ||--o{ coupon_usages : "uses"
    users ||--o{ reviews : "writes"
    users ||--o{ support_tickets : "creates"
    users |o--o{ support_tickets : "assigned_to"
    users ||--o{ return_requests : "submits"
    users |o--o{ return_requests : "approves"
    users |o--o{ warranty_requests : "handles"
    users ||--o{ activity_logs : "logs"

    categories |o--o{ categories : "parent_of"
    categories ||--o{ products : "categorizes"
    brands |o--o{ products : "manufactures"
    products ||--o{ product_variants : "has"
    products ||--o{ product_images : "has"
    product_variants |o--o{ product_images : "has"
    products ||--o{ product_styles : "tagged"
    styles ||--o{ product_styles : "tags"
    products ||--o{ wishlist_items : "saved_in"
    products ||--o{ reviews : "receives"

    carts ||--o{ cart_items : "contains"
    product_variants ||--o{ cart_items : "in_cart"
    wishlists ||--o{ wishlist_items : "contains"

    addresses |o--o{ orders : "shipped_to"
    coupons |o--o{ orders : "applied_to"
    orders ||--o{ order_items : "contains"
    product_variants |o--o{ order_items : "ordered_as"
    orders ||--o{ payments : "paid_via"
    orders ||--o{ order_status_history : "tracks"
    orders ||--o{ coupon_usages : "records"
    coupons ||--o{ coupon_usages : "used_in"
    orders |o--o{ support_tickets : "relates_to"
    orders ||--o{ return_requests : "requested_for"

    order_items |o--o| reviews : "reviewed_by"
    order_items ||--o{ warranty_requests : "claimed_for"

    product_variants ||--o{ inventory_transactions : "tracks_stock"
    product_variants ||--o{ inventory_requests : "restock_for"
```
