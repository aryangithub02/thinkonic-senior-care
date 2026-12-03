function sendSuccess(res, { statusCode = 200, message = 'OK', data = null, meta = null } = {}) {
  const payload = {
    success: true,
    message,
    data
  };
  if (meta) payload.meta = meta;
  return res.status(statusCode).json(payload);
}

function sendError(res, { statusCode = 500, code = 'INTERNAL_ERROR', message = 'An unexpected error occurred', details = null } = {}) {
  const payload = {
    success: false,
    error: {
      code,
      message
    }
  };
  if (details) payload.error.details = details;
  return res.status(statusCode).json(payload);
}

module.exports = {
  sendSuccess,
  sendError
};
