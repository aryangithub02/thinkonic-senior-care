const express = require('express');
const { getMe, getPermissionsMatrix, verifyToken } = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.get('/me', requireAuth, getMe);
router.get('/permissions', requireAuth, getPermissionsMatrix);
router.post(
  '/verify-token',
  validateRequest({
    body: {
      token: { required: true, type: 'string', minLength: 10 }
    }
  }),
  verifyToken
);

module.exports = router;
