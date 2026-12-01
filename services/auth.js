const crypto = require('crypto');
const http = require('http');
const https = require('https');
const config = require('../config');

/**
 * Credential verification and stateless session tokens.
 *
 * Two providers are supported (AUTH_PROVIDER):
 *  - "server-manager": credentials are checked against Server Manager's
 *    POST /api/auth/verify endpoint (production setup).
 *  - "local": credentials are checked against the `users` table of this
 *    app's SQLite database (standalone / development setup).
 *
 * After a successful login the client receives a signed, expiring session
 * token (HMAC-SHA256). The password is never stored in the browser.
 */

function verifyWithServerManager(service, username, password) {
  return new Promise((resolve) => {
    const postData = JSON.stringify({ service, username, password });
    let url;
    try {
      url = new URL('/api/auth/verify', config.SERVER_MANAGER_URL);
    } catch {
      return resolve(false);
    }
    const client = url.protocol === 'https:' ? https : http;
    const headers = { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(postData) };
    if (config.SERVER_MANAGER_TOKEN) headers['X-Service-Token'] = config.SERVER_MANAGER_TOKEN;

    const req = client.request({
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: 'POST',
      headers,
      timeout: 5000
    }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(body).valid === true); } catch { resolve(false); }
      });
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
    req.write(postData);
    req.end();
  });
}

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(String(a)).digest();
  const hb = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function verifyWithLocalDb(username, password) {
  // Lazy require to avoid a circular import (database -> config -> ...)
  const db = require('../db/database');
  const row = db.db.prepare('SELECT password FROM users WHERE username = ?').get(username);
  return Boolean(row) && safeEqual(row.password, password);
}

async function verifyCredentials(username, password) {
  if (!username || !password) return false;
  if (config.AUTH_PROVIDER === 'local') return verifyWithLocalDb(username, password);
  return verifyWithServerManager('ekg', username, password);
}

function sign(payload) {
  return crypto.createHmac('sha256', config.SESSION_SECRET).update(payload).digest('base64url');
}

function createSessionToken(username) {
  const payload = Buffer.from(JSON.stringify({
    u: username,
    exp: Date.now() + config.SESSION_TTL_HOURS * 3600 * 1000
  })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

/** Returns the username for a valid, unexpired token, otherwise null. */
function verifySessionToken(token) {
  if (typeof token !== 'string' || !token.includes('.')) return null;
  const [payload, signature] = token.split('.', 2);
  if (!safeEqual(sign(payload), signature)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (typeof data.exp !== 'number' || data.exp < Date.now()) return null;
    return data.u;
  } catch {
    return null;
  }
}

/** Parses "Authorization: Basic base64(user:pass)". */
function parseBasicAuth(header) {
  if (!header || !header.startsWith('Basic ')) return null;
  const decoded = Buffer.from(header.slice(6), 'base64').toString('utf8');
  const idx = decoded.indexOf(':');
  if (idx < 0) return null;
  return { username: decoded.slice(0, idx), password: decoded.slice(idx + 1) };
}

/**
 * Express middleware: requires "Authorization: Bearer <session token>".
 * A `?token=` query parameter is accepted only for GET requests so that the
 * browser can open PDFs in an <iframe> or a download link.
 */
function requireAuth(req, res, next) {
  let token = null;
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) token = header.slice(7).trim();
  else if (req.method === 'GET' && typeof req.query.token === 'string') token = req.query.token;

  const username = verifySessionToken(token);
  if (!username) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  req.user = { username };
  return next();
}

module.exports = {
  verifyCredentials,
  createSessionToken,
  verifySessionToken,
  parseBasicAuth,
  requireAuth
};
