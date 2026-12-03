const { AppError } = require('./errorHandler');
const { verifyAndLoadUser } = require('../services/authService');
const { createUserScopedClient } = require('../config/supabase');

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : '';
}

async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new AppError('Authentication required. Provide a valid Bearer access token.', {
        statusCode: 401,
        code: 'UNAUTHORIZED'
      }));
    }

    const userContext = await verifyAndLoadUser(token);
    if (userContext.status !== 'Active') {
      return next(new AppError(`Account status is "${userContext.status}". Active account required.`, {
        statusCode: 403,
        code: 'ACCOUNT_INACTIVE'
      }));
    }

    req.accessToken = token;
    req.user = userContext;
    req.supabase = createUserScopedClient(token);
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  extractBearerToken,
  requireAuth
};
