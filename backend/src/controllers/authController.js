const { sendSuccess } = require('../utils/response');
const { PERMISSION_GROUPS, SENSITIVE_PERMISSIONS } = require('../utils/permissions');
const { verifyAndLoadUser } = require('../services/authService');

function getMe(req, res) {
  return sendSuccess(res, {
    message: 'Authenticated user context.',
    data: {
      user: req.user
    }
  });
}

function getPermissionsMatrix(req, res) {
  return sendSuccess(res, {
    message: 'Effective role & module permission matrix.',
    data: {
      role: req.user.role,
      modulePermissions: req.user.modulePermissions,
      sensitivePermissions: req.user.sensitivePermissions,
      permissionRegistry: {
        groups: PERMISSION_GROUPS,
        sensitive: SENSITIVE_PERMISSIONS
      }
    }
  });
}

async function verifyToken(req, res, next) {
  try {
    const { token } = req.body;
    const userContext = await verifyAndLoadUser(token);
    return sendSuccess(res, {
      message: 'Supabase Auth token verified.',
      data: {
        valid: true,
        user: userContext
      }
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getMe,
  getPermissionsMatrix,
  verifyToken
};
