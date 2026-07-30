const FtpSrv = require('ftp-srv');
const path = require('path');
const fs = require('fs');
const os = require('os');
const http = require('http');
const config = require('../config');
const db = require('../db/database');
const { extractMetadata } = require('./metadata-extractor');

const SERVER_MANAGER_URL = process.env.SERVER_MANAGER_URL || 'http://192.0.2.10:8082';

function verifyWithServerManager(service, username, password) {
  return new Promise((resolve) => {
    const postData = JSON.stringify({ service, username, password });
    const url = new URL(`${SERVER_MANAGER_URL}/api/auth/verify`);
    const req = http.request({
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(postData) },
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

/**
 * Resolves the server's primary local IPv4 address.
 */
function getLocalIpAddress() {
  const interfaces = os.networkInterfaces();
  for (const name in interfaces) {
    for (const net of interfaces[name]) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return '127.0.0.1';
}

/**
 * Initializes and starts the FTP server.
 */
function initFtp() {
  const pasvUrl = process.env.FTP_PASV_URL || getLocalIpAddress();
  const pasvMin = parseInt(process.env.FTP_PASV_MIN || '30000', 10);
  const pasvMax = parseInt(process.env.FTP_PASV_MAX || '30100', 10);

  console.log(`[FTP] Configurando PASV URL: ${pasvUrl} (Puertos: ${pasvMin}-${pasvMax})`);

  const ftpServer = new FtpSrv({
    url: `ftp://0.0.0.0:${config.FTP_PORT}`,
    anonymous: false,
    pasv_url: pasvUrl,
    pasv_min: pasvMin,
    pasv_max: pasvMax,
    greeting: 'ECG Manager FTP Server ready.'
  });

  ftpServer.on('login', async ({ connection, username, password }, resolve, reject) => {
    const clientIp = connection.ip || (connection.socket && connection.socket.remoteAddress) || 'unknown';

    const valid = await verifyWithServerManager('ekg', username, password);
    if (!valid) {
      console.warn(`[FTP] Authentication failed for user: ${username} from ${clientIp}`);
      db.addLog('ftp_auth_fail', `Fallo de autenticación FTP para el usuario: ${username}`, clientIp);
      return reject(new Error('Invalid username or password'));
    }

    console.log(`[FTP] Authenticated user: ${username} from ${clientIp}`);
    db.addLog('ftp_auth_success', `Cliente conectado e identificado como: ${username}`, clientIp);

      // Hook into upload completion (STOR command)
      connection.on('STOR', (error, filePath) => {
        if (error) {
          console.error(`[FTP] Upload failed for path: ${filePath}`, error);
          db.addLog('ftp_upload_error', `Error al subir archivo: ${filePath}. Detalle: ${error.message}`, clientIp);
          return;
        }

        // Delay execution slightly to ensure file handle is released
        setTimeout(() => {
          try {
            // ftp-srv paths are resolved relative to storage root
            const absolutePath = path.isAbsolute(filePath)
              ? filePath
              : path.join(config.STORAGE_DIR, filePath);

            if (!fs.existsSync(absolutePath)) {
              console.warn(`[FTP] File not found after upload at: ${absolutePath}`);
              return;
            }

            const stats = fs.statSync(absolutePath);
            const filename = path.basename(absolutePath);
            
            // Check if file is inside a subdirectory
            const relativePath = path.relative(config.STORAGE_DIR, absolutePath);
            const pathParts = relativePath.split(path.sep);
            
            let parentFolder = null;
            if (pathParts.length > 1) {
              parentFolder = pathParts[0];
            }

            // Extract metadata
            const meta = extractMetadata(filename, parentFolder);

            let finalPath = absolutePath;
            
            // If uploaded to root, move it to the corresponding subfolder automatically
            if (!parentFolder && meta.folder && meta.folder !== 'inbox') {
              const targetDir = path.join(config.STORAGE_DIR, meta.folder);
              if (!fs.existsSync(targetDir)) {
                fs.mkdirSync(targetDir, { recursive: true });
              }
              finalPath = path.join(targetDir, filename);
              fs.renameSync(absolutePath, finalPath);
              console.log(`[FTP] Reorganized ${filename} -> folder "${meta.folder}"`);
            }

            // Save metadata to SQLite
            const fileData = {
              filename,
              filepath: finalPath,
              folder: meta.folder,
              patient_name: meta.patient_name,
              patient_id: meta.patient_id,
              file_size: stats.size,
              mime_type: 'application/pdf',
              uploaded_by: 'ftp'
            };

            db.saveFile(fileData);
            
            // Record upload audit log
            db.addLog('ftp_upload', `Electrocardiograma recibido por FTP: ${filename} (Carpeta: ${meta.folder})`, clientIp);
            console.log(`[FTP] File registered: ${filename} (Folder: ${meta.folder})`);
          } catch (err) {
            console.error(`[FTP] Error indexing uploaded file:`, err);
            db.addLog('ftp_index_error', `Error indexando archivo FTP ${filePath}: ${err.message}`, clientIp);
          }
        }, 100);
      });

      // Provide FTP storage path as root
      resolve({ root: config.STORAGE_DIR });
  });

  ftpServer.listen()
    .then(() => {
      console.log(`[FTP] Server is listening on port ${config.FTP_PORT}`);
    })
    .catch(err => {
      console.error(`[FTP] Server failed to start:`, err);
    });

  return ftpServer;
}

module.exports = {
  initFtp
};
