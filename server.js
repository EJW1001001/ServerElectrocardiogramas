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

// Import routes
const filesRouter = require('./routes/files');
const searchRouter = require('./routes/search');
const statsRouter = require('./routes/stats');
const configRouter = require('./routes/config');
const logsRouter = require('./routes/logs');

const app = express();

// Helmet security headers (bypass CSP to enable inline browser PDF rendering)
app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: false
}));

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Basic Auth Middleware using FTP credentials (JSON responses, no browser prompt)
const basicAuth = (req, res, next) => {
  let authHeader = req.headers.authorization;

  // Fallback to token query parameter (needed for browser iframes/downloads)
  if (!authHeader && req.query.token) {
    authHeader = `Basic ${req.query.token}`;
  }

  console.log('[Auth Debug] Path:', req.path, 'OriginalUrl:', req.originalUrl, 'Auth Header:', authHeader);
  if (!authHeader) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  try {
    const authParts = Buffer.from(authHeader.split(' ')[1], 'base64').toString().split(':');
    const user = authParts[0];
    const pass = authParts[1];

    const expectedUser = db.getSetting('ftp_username') || config.FTP_USER;
    const expectedPass = db.getSetting('ftp_password') || config.FTP_PASSWORD;

    console.log('[Auth Debug] Received:', { user, pass }, 'Expected:', { expectedUser, expectedPass });

    if (user === expectedUser && pass === expectedPass) {
      return next();
    }
  } catch (err) {
    console.error('[Auth] Error parsing basic auth:', err);
  }

  return res.status(401).json({ success: false, message: 'Invalid username or password' });
};

// Route basicAuth for API only, skipping login and upload endpoints
app.use('/api', (req, res, next) => {
  if (req.path === '/auth/login' || req.path === '/files/upload') {
    return next();
  }
  return basicAuth(req, res, next);
});

// Custom Login endpoint
app.post('/api/auth/login', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return res.status(400).json({ success: false, message: 'Authorization header required' });
  }

  try {
    const authParts = Buffer.from(authHeader.split(' ')[1], 'base64').toString().split(':');
    const user = authParts[0];
    const pass = authParts[1];

    const expectedUser = db.getSetting('ftp_username') || config.FTP_USER;
    const expectedPass = db.getSetting('ftp_password') || config.FTP_PASSWORD;

    if (user === expectedUser && pass === expectedPass) {
      return res.json({ success: true, message: 'Authenticated successfully' });
    }
  } catch (err) {
    console.error('[Auth] Login parsing error:', err);
  }

  return res.status(401).json({ success: false, message: 'Invalid credentials' });
});

// Log both to console and to file
const accessLogStream = fs.createWriteStream(config.LOG_FILE, { flags: 'a' });
app.use(morgan('combined', { stream: accessLogStream }));
app.use(morgan('dev')); // Dev output to stdout

// API routing
app.use('/api/files', filesRouter);
app.use('/api/search', searchRouter);
app.use('/api/stats', statsRouter);
app.use('/api/config', configRouter);
app.use('/api/logs', logsRouter);

// Serve Vue compiled frontend assets
const publicPath = path.join(__dirname, 'public');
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
try {
  initFtp();
} catch (err) {
  console.error('[Server] FTP server initialization failed:', err);
}

// Start HTTP Express Server
app.listen(config.PORT, '0.0.0.0', () => {
  console.log(`[HTTP] Express Web Server listening on port ${config.PORT}`);
});
