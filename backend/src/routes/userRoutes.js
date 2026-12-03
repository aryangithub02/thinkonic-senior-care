const express = require('express');
const { getUsers, patchUserPermissions } = require('../controllers/userController');
const { requireAuth } = require('../middleware/auth');
const { requireRole, requireModulePerm } = require('../middleware/authorize');
const { validateRequest } = require('../middleware/validate');
const { ROLES } = require('../utils/permissions');

const router = express.Router();

router.use(requireAuth);

router.get('/', requireModulePerm('users', 'read'), getUsers);

router.patch(
  '/:userId/permissions',
  requireRole('Owner'),
  validateRequest({
    params: {
      userId: { required: true, type: 'string', minLength: 2 }
    },
    body: {
      role: { required: false, type: 'string', enum: ROLES },
      modulePermissions: { required: false, type: 'object' },
      sensitivePermissions: { required: false, type: 'object' }
    }
  }),
  patchUserPermissions
);

module.exports = router;
