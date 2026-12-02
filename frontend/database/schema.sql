-- PoultryMind database schema (MySQL 8+)
-- Running this file DROPS and recreates poultrymind_db.
DROP DATABASE IF EXISTS poultrymind_db;
CREATE DATABASE poultrymind_db;
USE poultrymind_db;

CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    farm_name VARCHAR(120) NOT NULL,
    role ENUM('owner', 'manager') DEFAULT 'owner',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE poultry_flocks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    batch_name VARCHAR(80) NOT NULL,
    bird_type ENUM('Layer', 'Broiler', 'Breeder') DEFAULT 'Layer',
    initial_count INT NOT NULL CHECK (initial_count >= 0),
    current_count INT NOT NULL CHECK (current_count >= 0),
    hatch_date DATE NOT NULL,
    status ENUM('Active', 'Sold', 'Closed') DEFAULT 'Active',
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE egg_production (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    flock_id INT NULL,
    production_date DATE NOT NULL,
    eggs_collected INT NOT NULL CHECK (eggs_collected >= 0),
    damaged_eggs INT DEFAULT 0 CHECK (damaged_eggs >= 0),
    notes VARCHAR(255),
    is_sample TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (flock_id) REFERENCES poultry_flocks(id) ON DELETE SET NULL
);

CREATE TABLE inventory (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    item_name VARCHAR(100) NOT NULL,
    category ENUM('Feed', 'Medicine', 'Vaccine', 'Supplies') NOT NULL,
    quantity DECIMAL(10,2) NOT NULL CHECK (quantity >= 0),
    unit VARCHAR(20) NOT NULL,
    reorder_threshold DECIMAL(10,2) NOT NULL DEFAULT 10.00,
    purchase_price DECIMAL(10,2) NOT NULL CHECK (purchase_price >= 0),
    purchase_date DATE NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE feed_consumption (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    inventory_id INT NULL,
    consumption_date DATE NOT NULL,
    feed_type VARCHAR(80) NOT NULL,
    quantity_kg DECIMAL(10,2) NOT NULL CHECK (quantity_kg > 0),
    unit_cost DECIMAL(10,2) NOT NULL CHECK (unit_cost >= 0),
    total_cost DECIMAL(10,2) GENERATED ALWAYS AS (quantity_kg * unit_cost) STORED,
    is_sample TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (inventory_id) REFERENCES inventory(id) ON DELETE SET NULL
);

CREATE TABLE mortality_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    flock_id INT NULL,
    mortality_date DATE NOT NULL,
    bird_category ENUM('Layer', 'Broiler', 'Chick', 'Breeder') NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    cause_note VARCHAR(255),
    is_sample TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (flock_id) REFERENCES poultry_flocks(id) ON DELETE SET NULL
);

CREATE TABLE expenses (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    expense_date DATE NOT NULL,
    category ENUM('Feed', 'Medicine', 'Labor', 'Electricity', 'Equipment', 'Other') NOT NULL,
    description VARCHAR(255) NOT NULL,
    amount DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
    is_sample TINYINT(1) DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE revenue (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    sale_date DATE NOT NULL,
    source ENUM('Egg Sales', 'Bird Sales', 'Manure/Byproduct', 'Other') NOT NULL,
    quantity_desc VARCHAR(100),
    amount DECIMAL(10,2) NOT NULL CHECK (amount >= 0),
    is_sample TINYINT(1) DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Purchase history. expense_id links a purchase to the expense it created,
-- so spending is counted once (in `expenses`) and never double-counted.
CREATE TABLE inventory_purchases (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    inventory_id INT NOT NULL,
    purchase_date DATE NOT NULL,
    quantity DECIMAL(10,2) NOT NULL CHECK (quantity > 0),
    unit_price DECIMAL(10,2) NOT NULL CHECK (unit_price >= 0),
    total_cost DECIMAL(12,2) GENERATED ALWAYS AS (quantity * unit_price) STORED,
    expense_id INT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (inventory_id) REFERENCES inventory(id) ON DELETE CASCADE,
    FOREIGN KEY (expense_id) REFERENCES expenses(id) ON DELETE SET NULL
);

CREATE TABLE forecasting_records (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    generated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    horizon_days INT NOT NULL,
    predicted_total INT NOT NULL,
    model_used VARCHAR(80) NOT NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE anomaly_alerts (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    detected_date DATE NOT NULL,
    metric_type ENUM('Egg Production', 'Feed Consumption', 'Mortality') NOT NULL,
    severity ENUM('Low', 'Medium', 'High') NOT NULL,
    summary TEXT NOT NULL,
    is_resolved TINYINT(1) DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_alert (user_id, detected_date, metric_type),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE feed_plans (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    plan_name VARCHAR(100) NOT NULL,
    feed_type VARCHAR(80) NOT NULL,
    price_per_kg DECIMAL(10,2) NOT NULL CHECK (price_per_kg >= 0),
    daily_kg_per_100_birds DECIMAL(10,2) NOT NULL CHECK (daily_kg_per_100_birds > 0),
    notes VARCHAR(255),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE biosecurity_tasks (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    task_title VARCHAR(150) NOT NULL,
    category ENUM('Cleaning', 'Disinfection', 'Entry Protocol', 'Vaccination Check') NOT NULL,
    due_date DATE NOT NULL,
    status ENUM('Pending', 'Completed', 'Missed') DEFAULT 'Pending',
    completed_at DATETIME NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE visitor_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    visit_date DATE NOT NULL,
    visitor_name VARCHAR(100) NOT NULL,
    purpose VARCHAR(150) NOT NULL,
    vehicle_plate VARCHAR(40),
    sanitized_entry TINYINT(1) DEFAULT 1,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
