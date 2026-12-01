const express = require('express');
const router = express.Router();
const db = require('../db/database');

/**
 * GET /api/logs - List system audit logs (paginated)
 */
router.get('/', (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(500, Math.max(1, parseInt(req.query.limit, 10) || 50));

    const logData = db.listLogs({ page, limit });

    res.json({
      success: true,
      ...logData
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
