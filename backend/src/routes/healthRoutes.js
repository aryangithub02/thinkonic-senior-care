const express = require('express');
const { getHealth, getDetailedHealth } = require('../controllers/healthController');
const { requireAuth } = require('../middleware/auth');
const { requireRole } = require('../middleware/authorize');

const router = express.Router();

// Public safe health-check (never leaks credentials)
router.get('/', getHealth);

// Owner-only diagnostic view
router.get('/detailed', requireAuth, requireRole('Owner'), getDetailedHealth);

module.exports = router;
