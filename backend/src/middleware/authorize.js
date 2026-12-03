const { AppError } = require('./errorHandler');
const { hasModulePermission, hasSensitivePermission } = require('../utils/permissions');

function requireRole(...allowedRoles) {
  const roles = allowedRoles.flat();
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', { statusCode: 401, code: 'UNAUTHORIZED' }));
    }
    if (!roles.includes(req.user.role)) {
      return next(new AppError(`Role "${req.user.role}" is not permitted to perform this operation.`, {
        statusCode: 403,
        code: 'FORBIDDEN_ROLE'
      }));
    }
    return next();
  };
}

function requireModulePerm(route, level = 'read') {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', { statusCode: 401, code: 'UNAUTHORIZED' }));
    }
    if (!hasModulePermission(req.user, route, level)) {
      return next(new AppError(`Missing "${level}" permission for module "${route}".`, {
        statusCode: 403,
        code: 'FORBIDDEN_MODULE',
        details: { module: route, requiredLevel: level, role: req.user.role }
      }));
    }
    return next();
  };
}

function requireSensitivePerm(key, level = 'read') {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required.', { statusCode: 401, code: 'UNAUTHORIZED' }));
    }
    if (!hasSensitivePermission(req.user, key, level)) {
      return next(new AppError(`Sensitive data permission "${key}" (${level}) denied.`, {
        statusCode: 403,
        code: 'FORBIDDEN_SENSITIVE_DATA',
        details: { sensitiveKey: key, requiredLevel: level }
      }));
    }
    return next();
  };
}

module.exports = {
  requireRole,
  requireModulePerm,
  requireSensitivePerm
};
