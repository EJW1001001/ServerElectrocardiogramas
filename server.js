const express = require('express');
const path = require('path');
const fs = require('fs');
const cors = require('cors');
const morgan = require('morgan');
const helmet = require('helmet');
const config = require('./config');
const db = require('./db/database');
const { initFtp } = require('./services/ftp-server');
const { scanInbox } = require('./services/file-scanner');
const errorHandler = require('./middleware/error-handler');

const {
  verifyCredentials,
  createSessionToken,
  parseBasicAuth,
  requireAuth
} = require('./services/auth');

// Import routes
const filesRouter = require('./routes/files');
const searchRouter = require('./routes/search');
const statsRouter = require('./routes/stats');
const configRouter = require('./routes/config');
const logsRouter = require('./routes/logs');

const app = express();
app.disable('x-powered-by');
if (process.env.TRUST_PROXY) app.set('trust proxy', process.env.TRUST_PROXY);

// Helmet security headers (CSP disabled to allow the browser's inline PDF viewer)
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: false
}));

// CORS is off by default (the SPA is served from the same origin).
if (config.CORS_ORIGINS.length > 0) {
  app.use(cors({ origin: config.CORS_ORIGINS }));
}
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: false, limit: '1mb' }));

// Access log (console + file). Session tokens in query strings are redacted.
morgan.token('safe-url', (req) => (req.originalUrl || req.url).replace(/([?&]token=)[^&]*/g, '$1[REDACTED]'));
const LOG_FORMAT = ':remote-addr - [:date[clf]] ":method :safe-url HTTP/:http-version" :status :res[content-length] - :response-time ms';
const accessLogStream = fs.createWriteStream(config.LOG_FILE, { flags: 'a' });
app.use(morgan(LOG_FORMAT, { stream: accessLogStream }));
app.use(morgan(LOG_FORMAT));

// Simple in-memory limiter for failed logins (per IP)
const failedLogins = new Map();
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_FAILURES = 10;

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

/**
 * POST /api/auth/login
 * Accepts "Authorization: Basic base64(user:pass)" (or a JSON body with
 * username/password) and returns a signed session token.
 */
app.post('/api/auth/login', async (req, res) => {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const attempts = (failedLogins.get(ip) || []).filter(t => now - t < LOGIN_WINDOW_MS);
  if (attempts.length >= LOGIN_MAX_FAILURES) {
    return res.status(429).json({ success: false, message: 'Demasiados intentos fallidos. Intente más tarde.' });
  }

  const creds = parseBasicAuth(req.headers.authorization) ||
    (req.body && typeof req.body.username === 'string' ? { username: req.body.username, password: req.body.password } : null);
  if (!creds) {
    return res.status(400).json({ success: false, message: 'Credentials required' });
  }

  try {
    if (await verifyCredentials(creds.username, creds.password)) {
      failedLogins.delete(ip);
      db.addLog('web_login', `Inicio de sesión web: ${creds.username}`, ip);
      return res.json({
        success: true,
        message: 'Authenticated successfully',
        token: createSessionToken(creds.username),
        expiresInHours: config.SESSION_TTL_HOURS
      });
    }
  } catch (err) {
    console.error('[Auth] Login error:', err);
  }

  attempts.push(now);
  failedLogins.set(ip, attempts);
  db.addLog('web_login_fail', `Fallo de inicio de sesión web: ${String(creds.username).slice(0, 64)}`, ip);
  return res.status(401).json({ success: false, message: 'Invalid credentials' });
});

// Every other /api route requires a valid session token
app.use('/api', requireAuth);

// API routing
app.use('/api/files', filesRouter);
app.use('/api/search', searchRouter);
app.use('/api/stats', statsRouter);
app.use('/api/config', configRouter);
app.use('/api/logs', logsRouter);

// Serve the compiled Vue frontend (npm run build -> dist/)
const publicPath = path.join(__dirname, 'dist');
app.use(express.static(publicPath));

// Fallback all other client requests to Vue SPA router
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api')) {
    return next();
  }
  const indexFile = path.join(publicPath, 'index.html');
  if (fs.existsSync(indexFile)) {
    res.sendFile(indexFile);
  } else {
    res.status(200).send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>ECG Manager Web</title>
        <style>
          body { font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; background: #0f172a; color: #f8fafc; }
          .container { text-align: center; }
          .spinner { border: 4px solid rgba(255,255,255,0.1); width: 36px; height: 36px; border-radius: 50%; border-left-color: #6366f1; animation: spin 1s linear infinite; margin: 20px auto; }
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        </style>
      </head>
      <body>
        <div class="container">
          <h2>ECG Manager is starting...</h2>
          <p>Compiling assets. Please refresh in a moment.</p>
          <div class="spinner"></div>
        </div>
      </body>
      </html>
    `);
  }
});

// Error handling middleware
app.use(errorHandler);

// Run initial storage scan to sync files with database
try {
  scanInbox();
} catch (err) {
  console.error('[Server] Initial file scan failed:', err);
}

// Start FTP Server
if (config.FTP_ENABLED) {
  try {
    initFtp();
  } catch (err) {
    console.error('[Server] FTP server initialization failed:', err);
  }
}

// Start HTTP Express Server
if (require.main === module) {
  app.listen(config.PORT, config.HOST, () => {
    console.log(`[HTTP] Express Web Server listening on ${config.HOST}:${config.PORT}`);
  });
}

module.exports = app;
