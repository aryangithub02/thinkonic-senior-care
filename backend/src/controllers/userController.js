const { sendSuccess } = require('../utils/response');
const { listApplicationUsers, updateUserPermissions } = require('../services/authService');

async function getUsers(req, res, next) {
  try {
    const result = await listApplicationUsers();
    return sendSuccess(res, {
      message: 'Application users fetched.',
      data: result
    });
  } catch (err) {
    return next(err);
  }
}

async function patchUserPermissions(req, res, next) {
  try {
    const { userId } = req.params;
    const { role, modulePermissions, sensitivePermissions } = req.body;
    const updated = await updateUserPermissions(userId, { role, modulePermissions, sensitivePermissions });
    return sendSuccess(res, {
      message: `Updated permissions for ${userId}.`,
      data: { user: updated }
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getUsers,
  patchUserPermissions
};
