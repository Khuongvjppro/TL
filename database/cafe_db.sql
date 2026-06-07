-- =====================================================
-- DATABASE: QUẢN LÝ QUÁN CAFE
-- Trường: Đại học Nông Lâm
-- =====================================================

CREATE DATABASE IF NOT EXISTS cafe_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE cafe_db;

-- =====================================================
-- 1. BẢNG VAI TRÒ (ROLES)
-- =====================================================
CREATE TABLE roles (
    id      INT PRIMARY KEY AUTO_INCREMENT,
    name    VARCHAR(50) NOT NULL UNIQUE  -- ADMIN, MANAGER, STAFF, CUSTOMER
);

INSERT INTO roles (id, name) VALUES
(1, 'ADMIN'),
(2, 'MANAGER'),
(3, 'STAFF'),
(4, 'CUSTOMER')
ON DUPLICATE KEY UPDATE name = VALUES(name);

-- =====================================================
-- 2. BẢNG NGƯỜI DÙNG / NHÂN VIÊN (USERS)
-- =====================================================
CREATE TABLE users (
    id           INT PRIMARY KEY AUTO_INCREMENT,
    full_name    VARCHAR(100) NOT NULL,
    username     VARCHAR(50)  NOT NULL UNIQUE,
    password     VARCHAR(255) NOT NULL,           -- Lưu dạng BCrypt hash
    phone        VARCHAR(15),
    delivery_address TEXT,
    province_code VARCHAR(20),
    province_name VARCHAR(100),
    district_code VARCHAR(20),
    district_name VARCHAR(100),
    ward_code VARCHAR(20),
    ward_name VARCHAR(100),
    role_id      INT NOT NULL,
    is_active    BOOLEAN DEFAULT TRUE,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (role_id) REFERENCES roles(id)
);

-- Tài khoản mặc định (password: 123456, đã mã hóa BCrypt)
INSERT INTO users (full_name, username, password, phone, role_id) VALUES
('Quản trị viên', 'admin', '$2b$10$uDW9D8m2E0p7w70GPeVsEOZ8HAbiDSf/EkYb6K0F4I2/Brgd7jrCC', '0909000001', 1),
('Quản lý', 'manager', '$2b$10$uDW9D8m2E0p7w70GPeVsEOZ8HAbiDSf/EkYb6K0F4I2/Brgd7jrCC', '0909000002', 2),
('Nhân viên 1', 'staff01', '$2b$10$uDW9D8m2E0p7w70GPeVsEOZ8HAbiDSf/EkYb6K0F4I2/Brgd7jrCC', '0909000003', 3),
('Khách hàng', 'customer', '$2b$10$uDW9D8m2E0p7w70GPeVsEOZ8HAbiDSf/EkYb6K0F4I2/Brgd7jrCC', '0909000010', 4);

-- =====================================================
-- 3. BẢNG BÀN (CAFE_TABLES)
-- =====================================================
CREATE TABLE cafe_tables (
    id            INT PRIMARY KEY AUTO_INCREMENT,
    table_code    VARCHAR(20) NOT NULL UNIQUE,
    table_name    VARCHAR(100) NOT NULL,
    capacity      INT NOT NULL DEFAULT 4,
    status        ENUM('EMPTY', 'OCCUPIED', 'RESERVED', 'CLEANING') DEFAULT 'EMPTY',
    qr_token      VARCHAR(120) UNIQUE,
    is_active     BOOLEAN DEFAULT TRUE,
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at    DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

INSERT INTO cafe_tables (table_code, table_name, capacity, status, qr_token) VALUES
('B01', 'Bàn 01', 2, 'EMPTY', 'QR-B01'),
('B02', 'Bàn 02', 2, 'EMPTY', 'QR-B02'),
('B03', 'Bàn 03', 4, 'EMPTY', 'QR-B03'),
('B04', 'Bàn 04', 4, 'EMPTY', 'QR-B04'),
('B05', 'Bàn 05', 6, 'EMPTY', 'QR-B05');

-- =====================================================
-- 4. BẢNG NHÂN VIÊN (EMPLOYEES)
-- =====================================================
CREATE TABLE employees (
    id              INT PRIMARY KEY AUTO_INCREMENT,
    user_id         INT NOT NULL UNIQUE,
    employee_code   VARCHAR(30) NOT NULL UNIQUE,
    position        VARCHAR(50) DEFAULT 'STAFF',
    hire_date       DATE,
    salary          DECIMAL(12, 2) DEFAULT 0,
    status          ENUM('ACTIVE', 'INACTIVE') DEFAULT 'ACTIVE',
    created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id)
);

INSERT INTO employees (user_id, employee_code, position, hire_date, salary) VALUES
((SELECT id FROM users WHERE username = 'manager'), 'EMP-MGR-01', 'MANAGER', CURDATE(), 12000000),
((SELECT id FROM users WHERE username = 'staff01'), 'EMP-STF-01', 'STAFF', CURDATE(), 7000000);

-- =====================================================
-- 5. BẢNG DANH MỤC SẢN PHẨM (CATEGORIES)
-- =====================================================
CREATE TABLE categories (
    id          INT PRIMARY KEY AUTO_INCREMENT,
    name        VARCHAR(100) NOT NULL,
    description TEXT,
    is_active   BOOLEAN DEFAULT TRUE
);

INSERT INTO categories (name, description) VALUES
('Cà phê',    'Các loại cà phê nóng và đá'),
('Trà',       'Các loại trà trái cây, trà sữa'),
('Sinh tố',   'Sinh tố các loại trái cây'),
('Nước ép',   'Nước ép trái cây tươi'),
('Bánh ngọt', 'Bánh mì, bánh ngọt, snack');

-- =====================================================
-- 6. BẢNG SẢN PHẨM / MENU (PRODUCTS)
-- =====================================================
CREATE TABLE products (
    id            INT PRIMARY KEY AUTO_INCREMENT,
    name          VARCHAR(150) NOT NULL,
    description   TEXT,
    price         DECIMAL(10, 0) NOT NULL,       -- Giá VNĐ
    image_url     VARCHAR(255),
    category_id   INT NOT NULL,
    is_available  BOOLEAN DEFAULT TRUE,           -- Còn hàng hay không
    created_at    DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id)
);

INSERT INTO products (name, price, image_url, category_id) VALUES
('Cà phê đen',        25000,  'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600', 1),
('Cà phê sữa',        30000,  'https://images.unsplash.com/photo-1541167760496-1628856ab772?w=600', 1),
('Bạc xỉu',           32000,  'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?w=600', 1),
('Cappuccino',         45000,  'https://images.unsplash.com/photo-1572442388796-11668a67e53d?w=600', 1),
('Trà đào',            35000,  'https://images.unsplash.com/photo-1576092768241-dec231879fc3?w=600', 2),
('Trà sữa trân châu',  40000,  'https://images.unsplash.com/photo-1541658016709-82535e94bc69?w=600', 2),
('Trà chanh',          25000,  'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=600', 2),
('Sinh tố xoài',       45000,  'https://images.unsplash.com/photo-1553530666-ba11a7da3888?w=600', 3),
('Sinh tố bơ',         50000,  'https://images.unsplash.com/photo-1552611052-33e04de081de?w=600', 3),
('Nước ép cam',        40000,  'https://images.unsplash.com/photo-1621506289937-a8e4df240d0b?w=600', 4),
('Bánh mì bơ',         20000,  'https://images.unsplash.com/photo-1509440159596-0249088772ff?w=600', 5),
('Bánh croissant',     35000,  'https://images.unsplash.com/photo-1555507036-ab1f4038808a?w=600', 5);

-- View để đồng bộ với tên bảng menu_items theo tài liệu yêu cầu
CREATE OR REPLACE VIEW menu_items AS
SELECT
    p.id,
    p.name,
    p.description,
    p.price,
    p.image_url,
    p.category_id,
    p.is_available,
    p.created_at
FROM products p;

-- =====================================================
-- 7. BẢNG ĐƠN HÀNG (ORDERS)
-- =====================================================
CREATE TABLE orders (
    id           INT PRIMARY KEY AUTO_INCREMENT,
    user_id      INT NOT NULL,                  -- Người tạo đơn
    table_id     INT NULL,                      -- Null cho đơn mang đi/online
    status       ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'CANCELLED') DEFAULT 'PENDING',
    total_amount DECIMAL(10, 0) DEFAULT 0,
    subtotal_amount DECIMAL(10, 0) DEFAULT 0,
    delivery_fee DECIMAL(10, 0) DEFAULT 0,
    customer_name VARCHAR(100),
    customer_phone VARCHAR(20),
    delivery_address TEXT,
    note         TEXT,
    created_at   DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at   DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id)  REFERENCES users(id),
    FOREIGN KEY (table_id) REFERENCES cafe_tables(id) ON DELETE SET NULL
);

CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_table_id ON orders(table_id);

-- =====================================================
-- 8. BẢNG CHI TIẾT ĐƠN HÀNG (ORDER_ITEMS)
-- =====================================================
CREATE TABLE order_items (
    id          INT PRIMARY KEY AUTO_INCREMENT,
    order_id    INT NOT NULL,
    product_id  INT NOT NULL,
    quantity    INT NOT NULL DEFAULT 1,
    unit_price  DECIMAL(10, 0) NOT NULL,        -- Giá tại thời điểm đặt
    subtotal    DECIMAL(10, 0) NOT NULL,        -- quantity * unit_price
    note        VARCHAR(255),                   -- Ghi chú: ít đường, nhiều đá...
    status      ENUM('ACTIVE', 'CANCELLED') DEFAULT 'ACTIVE',
    cancel_reason VARCHAR(255),
    FOREIGN KEY (order_id)   REFERENCES orders(id)   ON DELETE CASCADE,
    FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE INDEX idx_order_items_order_id ON order_items(order_id);
CREATE INDEX idx_order_items_product_id ON order_items(product_id);

-- =====================================================
-- 9. BẢNG THANH TOÁN (PAYMENTS)
-- =====================================================
CREATE TABLE payments (
    id             INT PRIMARY KEY AUTO_INCREMENT,
    order_id       INT NOT NULL UNIQUE,
    method         ENUM('CASH', 'TRANSFER', 'MOMO', 'VNPAY') DEFAULT 'CASH',
    status         ENUM('PENDING', 'SUCCESS', 'FAILED', 'REFUNDED') DEFAULT 'SUCCESS',
    amount         DECIMAL(10, 0) NOT NULL,
    transaction_ref VARCHAR(100),
    paid_at        DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(id)
);

CREATE INDEX idx_payments_paid_at ON payments(paid_at);
CREATE INDEX idx_payments_status ON payments(status);

-- =====================================================
-- 10. BẢNG BÁO CÁO TỔNG HỢP (REPORTS)
-- =====================================================
CREATE TABLE reports (
    id               INT PRIMARY KEY AUTO_INCREMENT,
    period_type      ENUM('DAILY', 'MONTHLY') NOT NULL,
    period_start     DATE NOT NULL,
    period_end       DATE NOT NULL,
    total_revenue    DECIMAL(12, 0) DEFAULT 0,
    total_orders     INT DEFAULT 0,
    top_item_name    VARCHAR(150),
    generated_at     DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uk_reports_period (period_type, period_start, period_end)
);

-- =====================================================
-- XEM LẠI CẤU TRÚC
-- =====================================================
SELECT TABLE_NAME, TABLE_COMMENT 
FROM information_schema.TABLES 
WHERE TABLE_SCHEMA = 'cafe_db';
