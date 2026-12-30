CREATE DATABASE IF NOT EXISTS portfolio CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;
USE portfolio;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  display_name VARCHAR(100) NOT NULL DEFAULT 'Admin',
  last_login_at TIMESTAMP NULL DEFAULT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE settings (
  id TINYINT UNSIGNED PRIMARY KEY DEFAULT 1,
  site_title VARCHAR(100) NOT NULL DEFAULT 'Portfolio',
  meta_description VARCHAR(255) NULL,
  owner_name VARCHAR(100) NOT NULL DEFAULT 'Lahiru Gajaweera',
  role_title VARCHAR(150) NOT NULL DEFAULT 'Software Engineering Intern',
  hero_headline VARCHAR(255) NOT NULL,
  hero_subline VARCHAR(500) NOT NULL,
  bio TEXT NULL,
  university VARCHAR(255) NULL,
  degree VARCHAR(255) NULL,
  location VARCHAR(100) NULL DEFAULT 'Sri Lanka',
  email VARCHAR(255) NOT NULL,
  github_url VARCHAR(255) NULL,
  linkedin_url VARCHAR(255) NULL,
  cv_url VARCHAR(255) NULL,
  avatar_url VARCHAR(500) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_settings_single_row CHECK (id = 1)
) ENGINE=InnoDB;

CREATE TABLE projects (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(150) NOT NULL UNIQUE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  my_role VARCHAR(255) NULL,
  problem TEXT NULL,
  challenges TEXT NULL,
  result TEXT NULL,
  screenshots JSON NULL,
  tags JSON NOT NULL,
  demo_url VARCHAR(500) NULL,
  source_url VARCHAR(500) NULL,
  image_url VARCHAR(500) NULL,
  featured BOOLEAN NOT NULL DEFAULT FALSE,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_projects_order (display_order, id)
) ENGINE=InnoDB;

CREATE TABLE skills (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  category VARCHAR(100) NOT NULL,
  name VARCHAR(100) NOT NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_skills_category (category, display_order)
) ENGINE=InnoDB;

CREATE TABLE certifications (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  issuer VARCHAR(255) NOT NULL,
  date_earned DATE NULL,
  expiry_date DATE NULL,
  credential_id VARCHAR(255) NULL,
  credential_url VARCHAR(500) NULL,
  skills JSON NULL,
  image_url VARCHAR(500) NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_certs_order (display_order, date_earned)
) ENGINE=InnoDB;

-- One row for each stay at a company. positions holds the roles there, newest first:
-- [{ title, employment_type, work_mode, location, start: "YYYY-MM", end: "YYYY-MM" or null, description, skills: [] }]
CREATE TABLE experiences (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  company VARCHAR(255) NOT NULL,
  company_url VARCHAR(500) NULL,
  image_url VARCHAR(500) NULL,
  positions JSON NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Months are "YYYY-MM"; no end_month means still studying
CREATE TABLE educations (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  school VARCHAR(255) NOT NULL,
  school_url VARCHAR(500) NULL,
  image_url VARCHAR(500) NULL,
  degree VARCHAR(255) NULL,
  field_of_study VARCHAR(255) NULL,
  grade VARCHAR(100) NULL,
  start_month CHAR(7) NOT NULL,
  end_month CHAR(7) NULL,
  description TEXT NULL,
  skills JSON NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE achievements (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  description TEXT NULL,
  date_earned DATE NULL,
  url VARCHAR(500) NULL,
  display_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_achievements_order (display_order, date_earned)
) ENGINE=InnoDB;

CREATE TABLE messages (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_messages_read (is_read, created_at)
) ENGINE=InnoDB;

CREATE TABLE timeline_posts (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  category ENUM('skill','certification','achievement','project','milestone') NOT NULL DEFAULT 'milestone',
  event_date DATE NOT NULL,
  tags JSON NOT NULL,
  image_url VARCHAR(500) NULL,
  link_url VARCHAR(500) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_timeline_date (event_date, id)
) ENGINE=InnoDB;

-- Visitor counts per day; no information about the visitors themselves
CREATE TABLE daily_stats (
  stat_date DATE NOT NULL,
  event ENUM('page_view','cv_download') NOT NULL,
  total INT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (stat_date, event)
) ENGINE=InnoDB;

-- Deleted items; data holds the whole row so it can be put back
CREATE TABLE recycle_bin (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  item_type VARCHAR(30) NOT NULL,
  title VARCHAR(255) NOT NULL,
  data JSON NOT NULL,
  deleted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- SEED DATA
INSERT INTO settings (
  id, site_title, owner_name, role_title, 
  hero_headline, hero_subline, university, degree, email, github_url, linkedin_url
) VALUES (
  1, 'Lahiru Gajaweera — Software Developer', 'Lahiru Gajaweera', 'Software Engineering Intern Candidate', 
  'I build software that solves real problems.', 
  'Undergraduate in Industrial Information Technology at Uva Wellassa University, Sri Lanka.', 
  'Uva Wellassa University', 'BSc (Hons) Industrial Information Technology', 
  'you@example.com', 'https://github.com/yourusername', 'https://linkedin.com/in/yourusername'
);

INSERT INTO projects (slug, title, description, tags, demo_url, source_url, display_order) VALUES
  ('inventory-management', 'Inventory Management System', 'Full-stack web app for stock tracking with role-based access and a reporting dashboard.', '["Node.js","MySQL","Full-Stack"]', '#', '#', 1),
  ('student-result-portal', 'Student Result Portal', 'React dashboard for students to view results with filterable tables and charts.', '["React","CSS","Data"]', '#', '#', 2),
  ('library-management', 'Library Management (Java)', 'Desktop application built with Java and OOP principles for book lending and returns.', '["Java","OOP","Desktop"]', '#', '#', 3);

INSERT INTO skills (category, name, display_order) VALUES
  ('Languages', 'Java', 1), ('Languages', 'JavaScript', 2), ('Languages', 'SQL', 3),
  ('Frontend', 'React', 1), ('Frontend', 'HTML5', 2), ('Frontend', 'CSS3', 3), ('Frontend', 'Tailwind', 4),
  ('Backend', 'Node.js', 1), ('Backend', 'Express', 2), ('Backend', 'MySQL', 3), ('Backend', 'REST APIs', 4),
  ('Tools', 'Git', 1), ('Tools', 'GitHub', 2), ('Tools', 'VS Code', 3), ('Tools', 'Postman', 4);

-- The admin account is created by the backend from ADMIN_EMAIL and ADMIN_PASSWORD in .env
