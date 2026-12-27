-- Equivalent MySQL 8+ DDL for Aiven MySQL deployment
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  display_name VARCHAR(160) NOT NULL,
  password_hash VARCHAR(255) NULL,
  google_id VARCHAR(255) NULL UNIQUE,
  avatar_url VARCHAR(512) NULL,
  role ENUM('USER', 'MODERATOR', 'ADMIN') NOT NULL DEFAULT 'USER',
  provider ENUM('EMAIL', 'GOOGLE') NOT NULL DEFAULT 'EMAIL',
  notif_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  notif_radius_km INT NOT NULL DEFAULT 5,
  notif_city_ids JSON NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS mosques (
  id VARCHAR(64) PRIMARY KEY,
  name_ar VARCHAR(255) NOT NULL,
  name_en VARCHAR(255) NOT NULL,
  city_id VARCHAR(64) NOT NULL,
  district_ar VARCHAR(255) NOT NULL,
  district_en VARCHAR(255) NOT NULL,
  address_ar VARCHAR(512) NOT NULL,
  address_en VARCHAR(512) NOT NULL,
  latitude DOUBLE NOT NULL,
  longitude DOUBLE NOT NULL,
  status ENUM('VERIFIED', 'PENDING_MOSQUE') NOT NULL DEFAULT 'VERIFIED',
  created_by_user_id VARCHAR(64) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_mosques_city_status (city_id, status),
  CONSTRAINT fk_mosques_user FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS cemeteries (
  id VARCHAR(64) PRIMARY KEY,
  name_ar VARCHAR(255) NOT NULL,
  name_en VARCHAR(255) NOT NULL,
  city_id VARCHAR(64) NOT NULL,
  address_ar VARCHAR(512) NOT NULL,
  address_en VARCHAR(512) NOT NULL,
  latitude DOUBLE NOT NULL,
  longitude DOUBLE NOT NULL,
  INDEX idx_cemeteries_city (city_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS funeral_notices (
  id VARCHAR(64) PRIMARY KEY,
  is_name_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  deceased_name VARCHAR(255) NULL,
  deceased_type ENUM('MALE', 'FEMALE', 'GENERAL') NOT NULL DEFAULT 'MALE',
  city_id VARCHAR(64) NOT NULL,
  death_date DATETIME(3) NULL,
  notes VARCHAR(1000) NULL,
  prayer_time DATETIME(3) NOT NULL,
  prayer_slot VARCHAR(32) NOT NULL DEFAULT 'custom',
  mosque_id VARCHAR(64) NOT NULL,
  burial_time DATETIME(3) NULL,
  cemetery_name VARCHAR(255) NULL,
  cemetery_lat DOUBLE NULL,
  cemetery_lng DOUBLE NULL,
  info_source VARCHAR(255) NOT NULL,
  expires_at DATETIME(3) NOT NULL,
  status ENUM('PUBLISHED', 'DELETED') NOT NULL DEFAULT 'PUBLISHED',
  created_by_user_id VARCHAR(64) NOT NULL,
  deleted_at DATETIME(3) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  INDEX idx_funerals_active (city_id, status, expires_at),
  INDEX idx_funerals_mosque_time (mosque_id, prayer_time),
  INDEX idx_funerals_owner (created_by_user_id, status),
  CONSTRAINT fk_funerals_mosque FOREIGN KEY (mosque_id) REFERENCES mosques(id) ON DELETE RESTRICT,
  CONSTRAINT fk_funerals_user FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS funeral_confirmations (
  id VARCHAR(64) PRIMARY KEY,
  funeral_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_confirmation (funeral_id, user_id),
  CONSTRAINT fk_conf_funeral FOREIGN KEY (funeral_id) REFERENCES funeral_notices(id) ON DELETE CASCADE,
  CONSTRAINT fk_conf_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS funeral_claims (
  id VARCHAR(64) PRIMARY KEY,
  funeral_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  relationship VARCHAR(160) NOT NULL,
  note VARCHAR(500) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_claim (funeral_id, user_id),
  CONSTRAINT fk_claim_funeral FOREIGN KEY (funeral_id) REFERENCES funeral_notices(id) ON DELETE CASCADE,
  CONSTRAINT fk_claim_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS funeral_reports (
  id VARCHAR(64) PRIMARY KEY,
  funeral_id VARCHAR(64) NOT NULL,
  reported_by_user_id VARCHAR(64) NOT NULL,
  reason VARCHAR(120) NOT NULL,
  details VARCHAR(500) NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_report (funeral_id, reported_by_user_id),
  CONSTRAINT fk_rep_funeral FOREIGN KEY (funeral_id) REFERENCES funeral_notices(id) ON DELETE CASCADE,
  CONSTRAINT fk_rep_user FOREIGN KEY (reported_by_user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
