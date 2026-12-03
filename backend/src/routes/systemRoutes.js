const express = require('express');
const { inspectDatabase } = require('../controllers/systemController');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');

const router = express.Router();

router.get('/db-inspect', requireAuth, requireRole('Owner'), inspectDatabase);

module.exports = router;
