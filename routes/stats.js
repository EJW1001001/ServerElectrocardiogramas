const express = require('express');
const router = express.Router();
const db = require('../db/database');

/**
 * GET /api/stats - Retrieve system stats (total files, size, last upload, today uploads)
 */
router.get('/', (req, res, next) => {
  try {
    const stats = db.getStats();
    res.json({
      success: true,
      stats
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
