const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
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

let SESSION_SECRET = process.env.SESSION_SECRET || '';
if (SESSION_SECRET.length < 32) {
  console.warn('[Config] SESSION_SECRET missing or shorter than 32 chars: using a random one (sessions reset on restart).');
  SESSION_SECRET = crypto.randomBytes(48).toString('base64url');
}

module.exports = {
  PORT: parseInt(process.env.PORT || '4000', 10),
  HOST: process.env.HOST || '0.0.0.0',
  FTP_ENABLED: (process.env.FTP_ENABLED || 'true').toLowerCase() !== 'false',
  FTP_PORT: parseInt(process.env.FTP_PORT || '2121', 10),
  // Optional credentials shown in the "Credenciales FTP" screen (no hardcoded defaults)
  FTP_USER: process.env.FTP_USER || '',
  FTP_PASSWORD: process.env.FTP_PASSWORD || '',
  STORAGE_DIR,
  DB_PATH,
  NODE_ENV: process.env.NODE_ENV || 'development',
  LOG_FILE: path.join(LOGS_DIR, 'app.log'),
  // Authentication
  AUTH_PROVIDER: (process.env.AUTH_PROVIDER || 'server-manager').toLowerCase(),
  SERVER_MANAGER_URL: process.env.SERVER_MANAGER_URL || 'http://localhost:8082',
  SERVER_MANAGER_TOKEN: process.env.SERVER_MANAGER_TOKEN || '',
  SESSION_SECRET,
  SESSION_TTL_HOURS: parseInt(process.env.SESSION_TTL_HOURS || '8', 10),
  // Comma-separated list of allowed cross-origin callers (empty = same-origin only)
  CORS_ORIGINS: (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
  MAX_UPLOAD_MB: parseInt(process.env.MAX_UPLOAD_MB || '50', 10)
};
