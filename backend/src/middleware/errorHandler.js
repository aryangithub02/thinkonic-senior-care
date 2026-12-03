const { sendError } = require('../utils/response');
const { getEnvConfig } = require('../config/env');

class AppError extends Error {
  constructor(message, { statusCode = 500, code = 'INTERNAL_ERROR', details = null } = {}) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    code: 'NOT_FOUND',
    message: `Route ${req.method} ${req.originalUrl} was not found.`
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const cfg = getEnvConfig();

  if (err && err.type === 'entity.parse.failed') {
    return sendError(res, {
      statusCode: 400,
      code: 'INVALID_JSON',
      message: 'Malformed JSON request body.'
    });
  }

  const statusCode = err.statusCode || 500;
  const code = err.code || (statusCode >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR');

  // Never log Authorization headers or secrets
  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl} -> ${statusCode} ${code}: ${err.message}`);
  }

  return sendError(res, {
    statusCode,
    code,
    message: err.message || 'An unexpected server error occurred.',
    details: err.details || (!cfg.isProduction && statusCode >= 500 ? { type: err.name } : null)
  });
}

module.exports = {
  AppError,
  notFoundHandler,
  errorHandler
};
