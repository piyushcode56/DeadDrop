CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(190) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  notify_downloads TINYINT(1) NOT NULL DEFAULT 1,
  token_version INT NOT NULL DEFAULT 0,  -- raised on password change, which logs out old logins
  email_verified TINYINT(1) NOT NULL DEFAULT 1,  -- sign up stores 0 until the emailed link is opened
  verify_hash CHAR(64) NULL,
  reset_hash CHAR(64) NULL,
  reset_expires DATETIME NULL,
  is_blocked TINYINT(1) NOT NULL DEFAULT 0,
  storage_mb INT NULL,   -- empty means the default limit
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS folders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (user_id, name),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS files (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  stored_name CHAR(36) NOT NULL,
  size INT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  folder_id INT NULL,
  starred TINYINT(1) NOT NULL DEFAULT 0,
  deleted_at DATETIME NULL,  -- set while the file is in the trash
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (folder_id) REFERENCES folders(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS shared_links (
  id INT AUTO_INCREMENT PRIMARY KEY,
  file_id INT NOT NULL,  -- one of the shared files; all of them are in link_files
  token VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  password_hash VARCHAR(100) NULL,
  expires_at DATETIME NULL,
  max_downloads INT NULL,
  download_count INT NOT NULL DEFAULT 0,
  revoked_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  message VARCHAR(500) NULL,
  allowed_emails TEXT NULL,  -- when set, the recipient needs a code sent to one of these
  reminded TINYINT(1) NOT NULL DEFAULT 0,
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS link_files (
  link_id INT NOT NULL,
  file_id INT NOT NULL,
  PRIMARY KEY (link_id, file_id),
  FOREIGN KEY (link_id) REFERENCES shared_links(id) ON DELETE CASCADE,
  FOREIGN KEY (file_id) REFERENCES files(id) ON DELETE CASCADE
);

-- One-time codes emailed to recipients
CREATE TABLE IF NOT EXISTS link_codes (
  link_id INT NOT NULL,
  email VARCHAR(190) NOT NULL,
  code_hash CHAR(64) NOT NULL,
  expires_at DATETIME NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  PRIMARY KEY (link_id, email),
  FOREIGN KEY (link_id) REFERENCES shared_links(id) ON DELETE CASCADE
);

-- Links that let other people send files to a user
CREATE TABLE IF NOT EXISTS upload_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  token VARCHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL UNIQUE,
  title VARCHAR(100) NOT NULL,
  expires_at DATETIME NOT NULL,
  max_files INT NOT NULL,
  file_count INT NOT NULL DEFAULT 0,
  closed_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- The encrypted contents of every file, cut into small pieces
CREATE TABLE IF NOT EXISTS file_chunks (
  name CHAR(36) NOT NULL,  -- files.stored_name
  seq INT NOT NULL,        -- order of the pieces
  data MEDIUMBLOB NOT NULL,
  PRIMARY KEY (name, seq)
);

-- Keeps its own copy of the file name, so the history stays after a file is deleted
CREATE TABLE IF NOT EXISTS access_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,  -- the file owner
  link_id INT NULL,      -- empty when the owner downloads their own file
  file_name VARCHAR(255) NOT NULL,
  action VARCHAR(20) NOT NULL,
  ip VARCHAR(45) NOT NULL,
  user_agent VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_id, id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
