const express = require('express');
const router = express.Router();
const db = require('../db/database');
const config = require('../config');

/**
 * GET /api/config/ftp - Get current FTP credentials
 */
router.get('/ftp', (req, res, next) => {
  try {
    const username = db.getSetting('ftp_username') || config.FTP_USER;
    const password = db.getSetting('ftp_password') || config.FTP_PASSWORD;
    res.json({
      success: true,
      username,
      password
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/config/ftp - Update FTP credentials
 */
router.post('/ftp', (req, res, next) => {
  try {
    const { username, password } = req.body;

    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password.trim()) {
      return res.status(400).json({ success: false, message: 'Username and password are required' });
    }

    db.setSetting('ftp_username', username.trim());
    db.setSetting('ftp_password', password.trim());

    // Log this change
    const clientIp = req.ip || req.connection.remoteAddress || 'unknown';
    db.addLog('config_change', `Credenciales FTP actualizadas (Usuario: ${username})`, clientIp);

    res.json({
      success: true,
      message: 'FTP credentials updated successfully'
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
