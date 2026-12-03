const { AppError } = require('./errorHandler');

/**
 * Lightweight request validator rejecting malformed fields before controllers run.
 * rules: { body?: { field: { required, type, enum, minLength } }, query?: {...}, params?: {...} }
 */
function validateRequest(rules = {}) {
  return (req, res, next) => {
    const errors = [];

    ['params', 'query', 'body'].forEach((section) => {
      const schema = rules[section];
      if (!schema) return;
      const source = req[section] || {};

      Object.entries(schema).forEach(([field, rule]) => {
        const val = source[field];
        const isMissing = val === undefined || val === null || val === '';

        if (rule.required && isMissing) {
          errors.push({ location: section, field, message: `${field} is required.` });
          return;
        }
        if (isMissing) return;

        if (rule.type === 'string' && typeof val !== 'string') {
          errors.push({ location: section, field, message: `${field} must be a string.` });
        } else if (rule.type === 'object' && (typeof val !== 'object' || Array.isArray(val))) {
          errors.push({ location: section, field, message: `${field} must be a JSON object.` });
        } else if (rule.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val))) {
          errors.push({ location: section, field, message: `${field} must be a valid email address.` });
        }

        if (rule.minLength && String(val).trim().length < rule.minLength) {
          errors.push({ location: section, field, message: `${field} must be at least ${rule.minLength} characters.` });
        }

        if (Array.isArray(rule.enum) && !rule.enum.includes(val)) {
          errors.push({ location: section, field, message: `${field} must be one of: ${rule.enum.join(', ')}.` });
        }
      });
    });

    if (errors.length) {
      return next(new AppError('Request validation failed.', {
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        details: errors
      }));
    }

    return next();
  };
}

module.exports = {
  validateRequest
};
