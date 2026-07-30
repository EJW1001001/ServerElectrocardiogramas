CREATE TABLE IF NOT EXISTS files (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  filename TEXT NOT NULL UNIQUE,
  filepath TEXT NOT NULL,
  folder TEXT,
  patient_name TEXT,
  patient_id TEXT,
  file_size INTEGER,
  mime_type TEXT DEFAULT 'application/pdf',
  uploaded_by TEXT DEFAULT 'ftp',
  status TEXT DEFAULT 'no_revisado',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Migration: add status column if missing (for existing databases)
ALTER TABLE files ADD COLUMN status TEXT DEFAULT 'no_revisado';

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_type TEXT NOT NULL,
  message TEXT,
  ip TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_files_filename ON files(filename);
CREATE INDEX IF NOT EXISTS idx_files_patient_name ON files(patient_name);
CREATE INDEX IF NOT EXISTS idx_files_patient_id ON files(patient_id);
CREATE INDEX IF NOT EXISTS idx_files_folder ON files(folder);
CREATE INDEX IF NOT EXISTS idx_files_created_at ON files(created_at);
CREATE INDEX IF NOT EXISTS idx_files_status ON files(status);
CREATE INDEX IF NOT EXISTS idx_logs_created_at ON logs(created_at);

-- Seed initial default FTP credentials
INSERT OR IGNORE INTO settings (key, value) VALUES ('ftp_username', 'admin');
INSERT OR IGNORE INTO settings (key, value) VALUES ('ftp_password', 'CHANGE_ME');

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO users (username, password) VALUES ('admin', 'CHANGE_ME');


