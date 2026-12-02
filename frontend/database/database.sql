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

-- ===== Sample data =====
USE poultrymind_db;

-- Demo User (Password: Demo@1234 -> bcrypt hash)
INSERT INTO users (id, full_name, email, password_hash, farm_name, role) VALUES
(1, 'Kayum Shaikh Bishal', 'demo@poultrymind.edu', '$2a$10$s8R2dQDtXQzBw5yDB5ETwOMH90u4bYCBD26hDkvLMkkfj2BgMVj1K', 'GreenValley Agro Poultry Farm', 'owner');

INSERT INTO poultry_flocks (user_id, batch_name, bird_type, initial_count, current_count, hatch_date, status) VALUES
(1, 'Batch A - Isa Brown Layers', 'Layer', 2500, 2465, DATE_SUB(CURDATE(), INTERVAL 180 DAY), 'Active'),
(1, 'Batch B - Lohmann Classic', 'Layer', 1500, 1488, DATE_SUB(CURDATE(), INTERVAL 120 DAY), 'Active');

-- 14 Days of Realistic Egg Production (includes a deliberate drop on day -2 to trigger Anomaly Detection)
INSERT INTO egg_production (user_id, flock_id, production_date, eggs_collected, damaged_eggs, notes, is_sample) VALUES
(1, 1, DATE_SUB(CURDATE(), INTERVAL 13 DAY), 3280, 18, 'Normal morning collection', 1),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 12 DAY), 3310, 15, 'Good weather', 1),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 11 DAY), 3345, 14, 'Steady laying rate', 1),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 3320, 20, 'Routine check', 1),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 9 DAY),  3390, 12, 'Peak output', 1),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 8 DAY),  3410, 16, 'Normal', 1),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 7 DAY),  3405, 14, 'Normal', 1),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 6 DAY),  3440, 19, 'Normal', 1),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 5 DAY),  3460, 15, 'High efficiency', 1),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 4 DAY),  3455, 13, 'Normal', 1),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 3 DAY),  3490, 17, 'Normal', 1),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY),  2610, 42, 'Sudden drop observed after heatwave', 1),
(1, 1, DATE_SUB(CURDATE(), INTERVAL 1 DAY),  3120, 22, 'Gradual recovery', 1),
(1, 1, CURDATE(),                            3380, 15, 'Stabilizing', 1);

-- 14 Days of Feed Consumption (includes a spike on day -2)
INSERT INTO feed_consumption (user_id, consumption_date, feed_type, quantity_kg, unit_cost, is_sample) VALUES
(1, DATE_SUB(CURDATE(), INTERVAL 13 DAY), 'Layer Mash Premium', 430.00, 58.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 12 DAY), 'Layer Mash Premium', 432.50, 58.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 11 DAY), 'Layer Mash Premium', 435.00, 58.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'Layer Mash Premium', 431.00, 58.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 9 DAY),  'Layer Mash Premium', 436.00, 58.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 8 DAY),  'Layer Mash Premium', 438.00, 58.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 7 DAY),  'Layer Mash Premium', 434.00, 58.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 6 DAY),  'Layer Mash Premium', 440.00, 58.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 5 DAY),  'Layer Mash Premium', 439.00, 58.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 4 DAY),  'Layer Mash Premium', 442.00, 58.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 3 DAY),  'Layer Mash Premium', 441.00, 58.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 2 DAY),  'Layer Mash Premium', 595.00, 58.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 1 DAY),  'Layer Mash Premium', 450.00, 58.00, 1),
(1, CURDATE(),                            'Layer Mash Premium', 442.00, 58.00, 1);

-- Mortality Records (includes a spike on day -2)
INSERT INTO mortality_records (user_id, mortality_date, bird_category, quantity, cause_note, is_sample) VALUES
(1, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'Layer', 2, 'Weakness', 1),
(1, DATE_SUB(CURDATE(), INTERVAL 7 DAY),  'Layer', 1, 'Natural', 1),
(1, DATE_SUB(CURDATE(), INTERVAL 5 DAY),  'Layer', 2, 'Heat stress', 1),
(1, DATE_SUB(CURDATE(), INTERVAL 2 DAY),  'Layer', 18, 'Sudden temperature spike in Shed 2', 1),
(1, DATE_SUB(CURDATE(), INTERVAL 1 DAY),  'Layer', 4, 'Post-stress recovery', 1),
(1, CURDATE(),                            'Layer', 2, 'Normal baseline', 1);

-- Inventory (with low-stock items)
INSERT INTO inventory (user_id, item_name, category, quantity, unit, reorder_threshold, purchase_price, purchase_date) VALUES
(1, 'Layer Mash Premium (50kg Bags)', 'Feed', 2400.00, 'kg', 1000.00, 139200.00, DATE_SUB(CURDATE(), INTERVAL 5 DAY)),
(1, 'Calcium & Shell Grit', 'Feed', 180.00, 'kg', 250.00, 5760.00, DATE_SUB(CURDATE(), INTERVAL 12 DAY)),
(1, 'Newcastle Disease Vaccine (Lasota)', 'Vaccine', 4.00, 'vials', 10.00, 1800.00, DATE_SUB(CURDATE(), INTERVAL 20 DAY)),
(1, 'Electrolyte & Vitamin Premix', 'Medicine', 18.00, 'packs', 15.00, 4140.00, DATE_SUB(CURDATE(), INTERVAL 8 DAY)),
(1, 'Virkon-S Broad Spectrum Disinfectant', 'Supplies', 6.00, 'liters', 10.00, 9300.00, DATE_SUB(CURDATE(), INTERVAL 15 DAY));

-- Expenses & Revenue
INSERT INTO expenses (user_id, expense_date, category, description, amount, is_sample) VALUES
(1, DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'Feed', 'Bulk Layer Mash Delivery', 203000.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 7 DAY),  'Labor', 'Weekly Farm Staff Wages', 18500.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 4 DAY),  'Electricity', 'Shed Ventilation & Lighting Bill', 21000.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 2 DAY),  'Medicine', 'Electrolytes & Cooling Supplements', 14500.00, 1);

INSERT INTO revenue (user_id, sale_date, source, quantity_desc, amount, is_sample) VALUES
(1, DATE_SUB(CURDATE(), INTERVAL 9 DAY), 'Egg Sales', '450 Trays (13,500 eggs)', 171000.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 'Egg Sales', '460 Trays (13,800 eggs)', 177100.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'Egg Sales', '420 Trays (12,600 eggs)', 157500.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 7 DAY), 'Bird Sales', '60 spent hens', 27000.00, 1),
(1, DATE_SUB(CURDATE(), INTERVAL 3 DAY), 'Manure/Byproduct', '35 bags poultry litter', 10500.00, 1);

-- Biosecurity Tasks & Visitor Logs
INSERT INTO biosecurity_tasks (user_id, task_title, category, due_date, status, completed_at) VALUES
(1, 'Footbath Disinfectant Replacement (All Sheds)', 'Disinfection', CURDATE(), 'Completed', NOW()),
(1, 'Shed 1 & 2 Waterline Sanitization', 'Cleaning', CURDATE(), 'Pending', NULL),
(1, 'Vehicle Tire Spray Gate Inspection', 'Entry Protocol', DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'Missed', NULL),
(1, 'Weekly Litter Moisture & Ammonia Audit', 'Cleaning', DATE_ADD(CURDATE(), INTERVAL 2 DAY), 'Pending', NULL);

INSERT INTO visitor_logs (user_id, visit_date, visitor_name, purpose, vehicle_plate, sanitized_entry) VALUES
(1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), 'Dr. Mahmudul Hasan (Veterinarian)', 'Routine Flock Inspection', 'DHA-GA-14-8821', 1),
(1, DATE_SUB(CURDATE(), INTERVAL 1 DAY), 'AgroFeed Logistics Driver', 'Feed Unloading at Gate', 'DHA-TA-11-3092', 1);

-- Purchase history for the sample inventory (not linked to expenses, so sample finance totals are unchanged)
INSERT INTO inventory_purchases (user_id, inventory_id, purchase_date, quantity, unit_price) VALUES
(1, 1, DATE_SUB(CURDATE(), INTERVAL 5 DAY), 2400.00, 58.00),
(1, 2, DATE_SUB(CURDATE(), INTERVAL 12 DAY), 180.00, 32.00),
(1, 3, DATE_SUB(CURDATE(), INTERVAL 20 DAY), 4.00, 450.00),
(1, 4, DATE_SUB(CURDATE(), INTERVAL 8 DAY), 18.00, 230.00),
(1, 5, DATE_SUB(CURDATE(), INTERVAL 15 DAY), 6.00, 1550.00);

-- Feed plans for the Feed Cost Optimization & Profit Simulation module
INSERT INTO feed_plans (user_id, plan_name, feed_type, price_per_kg, daily_kg_per_100_birds, notes) VALUES
(1, 'Plan A - Premium Layer Mash', 'Layer Mash Premium', 58.00, 11.00, 'Current feed, balanced layer ration'),
(1, 'Plan B - Economy Layer Mix', 'Economy Layer Mix', 49.00, 11.50, 'Cheaper per kg, slightly higher intake'),
(1, 'Plan C - High-Protein Layer', 'High-Protein Layer Feed', 66.00, 10.50, 'Costlier per kg, lower intake per bird');
