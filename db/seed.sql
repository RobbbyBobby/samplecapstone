-- Users (optional stub)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255),
  name VARCHAR(255)
);

-- Pantry items
CREATE TABLE IF NOT EXISTS pantry_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  name VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  quantity DECIMAL(10,2) DEFAULT 1,
  unit VARCHAR(50),
  purchased_at DATE,
  expires_at DATE,
  status ENUM('fresh','low','expired','consumed') DEFAULT 'fresh',
  notes TEXT,
  INDEX (user_id),
  INDEX (expires_at)
);

-- Recipes
CREATE TABLE IF NOT EXISTS recipes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  ingredients JSON NOT NULL, -- array of {name, qty, unit}
  steps JSON NOT NULL,
  tags JSON
);

-- Events (for analytics)
CREATE TABLE IF NOT EXISTS events (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT,
  pantry_item_id INT,
  type VARCHAR(50), -- added|consumed|expired|adjusted
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id),
  INDEX (pantry_item_id)
);

-- Seed user
INSERT INTO users (email, name) VALUES ('demo@example.com', 'Demo User');

-- Seed pantry items
INSERT INTO pantry_items (user_id, name, category, quantity, unit, purchased_at, expires_at, status)
VALUES
(1, 'Chicken Breast', 'Protein', 2, 'lbs', CURDATE() - INTERVAL 1 DAY, CURDATE() + INTERVAL 3 DAY, 'fresh'),
(1, 'Spinach', 'Produce', 1, 'bag', CURDATE() - INTERVAL 2 DAY, CURDATE() + INTERVAL 2 DAY, 'fresh'),
(1, 'Milk', 'Dairy', 1, 'gallon', CURDATE() - INTERVAL 5 DAY, CURDATE() + INTERVAL 2 DAY, 'low'),
(1, 'Tomato', 'Produce', 4, 'pcs', CURDATE() - INTERVAL 1 DAY, CURDATE() + INTERVAL 5 DAY, 'fresh');

-- Seed recipes
INSERT INTO recipes (title, ingredients, steps, tags) VALUES
(
  'Chicken and Spinach Pasta',
  JSON_ARRAY(
    JSON_OBJECT('name','Chicken Breast','qty',1,'unit','lb'),
    JSON_OBJECT('name','Spinach','qty',1,'unit','bag'),
    JSON_OBJECT('name','Pasta','qty',8,'unit','oz'),
    JSON_OBJECT('name','Garlic','qty',2,'unit','cloves')
  ),
  JSON_ARRAY('Cook pasta','Saute chicken','Add spinach and garlic','Combine with pasta'),
  JSON_ARRAY('quick','dinner')
),
(
  'Tomato Soup',
  JSON_ARRAY(
    JSON_OBJECT('name','Tomato','qty',4,'unit','pcs'),
    JSON_OBJECT('name','Onion','qty',1,'unit','pc'),
    JSON_OBJECT('name','Garlic','qty',2,'unit','cloves'),
    JSON_OBJECT('name','Broth','qty',2,'unit','cups')
  ),
  JSON_ARRAY('Saute aromatics','Add tomatoes and broth','Simmer and blend'),
  JSON_ARRAY('soup','vegetarian')
);
