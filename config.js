const path = require('path');
const fs = require('fs');
require('dotenv').config();

// Resolve paths relative to the project root unless they are absolute
function resolvePath(p) {
  if (!p) return null;
  return path.isAbsolute(p) ? p : path.resolve(__dirname, p);
}

const STORAGE_DIR = resolvePath(process.env.STORAGE_DIR || './storage/inbox');
const DB_PATH = resolvePath(process.env.DB_PATH || './db/ekg.db');
const LOGS_DIR = path.resolve(__dirname, './logs');

// Auto-create required directories
if (!fs.existsSync(STORAGE_DIR)) {
  fs.mkdirSync(STORAGE_DIR, { recursive: true });
}

const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

if (!fs.existsSync(LOGS_DIR)) {
  fs.mkdirSync(LOGS_DIR, { recursive: true });
}

module.exports = {
  PORT: parseInt(process.env.PORT || '4000', 10),
  FTP_PORT: parseInt(process.env.FTP_PORT || '21', 10),
  FTP_USER: process.env.FTP_USER || 'admin',
  FTP_PASSWORD: process.env.FTP_PASSWORD || 'CHANGE_ME',
  STORAGE_DIR,
  DB_PATH,
  NODE_ENV: process.env.NODE_ENV || 'development',
  LOG_FILE: path.join(LOGS_DIR, 'app.log')
};
