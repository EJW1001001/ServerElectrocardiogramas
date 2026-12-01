const express = require('express');
const router = express.Router();
const db = require('../db/database');

/**
 * GET /api/search?q=query - Search files by filename, patient name, or patient ID
 */
router.get('/', (req, res, next) => {
  try {
    const query = String(req.query.q || '').slice(0, 200);
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(req.query.limit, 10) || 20));

    // Reuse the search filter on listFiles
    const data = db.listFiles({
      page,
      limit,
      search: query
    });

    res.json(data);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
