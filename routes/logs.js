const express = require('express');
const router = express.Router();
const db = require('../db/database');

/**
 * GET /api/logs - List system audit logs (paginated)
 */
router.get('/', (req, res, next) => {
  try {
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '50', 10);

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
