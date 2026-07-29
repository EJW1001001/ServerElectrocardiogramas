const express = require('express');
const router = express.Router();
const db = require('../db/database');

/**
 * GET /api/search?q=query - Search files by filename, patient name, or patient ID
 */
router.get('/', (req, res, next) => {
  try {
    const query = req.query.q || '';
    const page = parseInt(req.query.page || '1', 10);
    const limit = parseInt(req.query.limit || '20', 10);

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
