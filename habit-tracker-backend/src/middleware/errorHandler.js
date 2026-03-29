/**
 * Centralized Express error handler.
 * Maps known error types and PostgreSQL error codes to appropriate HTTP responses.
 * Always returns: { success: false, error: { code, message, details? } }
 *
 * @param {Error} err
 * @param {import('express').Request}  req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const errorHandler = (err, req, res, next) => { // eslint-disable-line no-unused-vars
  console.error('[errorHandler]', err.message, err.stack);

  // ── Joi Validation Error ──────────────────────────────────────────────────
  if (err.isJoi || err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: {
        code:    'VALIDATION_ERROR',
        message: err.message,
        details: err.details?.map((d) => ({ field: d.path.join('.'), message: d.message })),
      },
    });
  }

  // ── PostgreSQL Unique Violation (23505) ───────────────────────────────────
  if (err.code === '23505') {
    const detail = err.detail || '';
    const match  = detail.match(/\((.+?)\)=\((.+?)\)/);
    const field  = match ? match[1] : 'field';
    return res.status(409).json({
      success: false,
      error: {
        code:    'CONFLICT',
        message: `A record with this ${field} already exists`,
      },
    });
  }

  // ── PostgreSQL Foreign Key Violation (23503) ──────────────────────────────
  if (err.code === '23503') {
    return res.status(404).json({
      success: false,
      error: {
        code:    'REFERENCE_NOT_FOUND',
        message: 'Referenced resource does not exist',
      },
    });
  }

  // ── PostgreSQL Check Violation (23514) ────────────────────────────────────
  if (err.code === '23514') {
    return res.status(400).json({
      success: false,
      error: {
        code:    'CONSTRAINT_VIOLATION',
        message: 'Data violates a database constraint',
        details: err.detail,
      },
    });
  }

  // ── Custom Unauthorized ───────────────────────────────────────────────────
  if (err.status === 401 || err.name === 'UnauthorizedError') {
    return res.status(401).json({
      success: false,
      error: { code: 'UNAUTHORIZED', message: err.message || 'Unauthorized' },
    });
  }

  // ── Custom Not Found ──────────────────────────────────────────────────────
  if (err.status === 404 || err.name === 'NotFoundError') {
    return res.status(404).json({
      success: false,
      error: { code: 'NOT_FOUND', message: err.message || 'Resource not found' },
    });
  }

  // ── Default 500 ───────────────────────────────────────────────────────────
  return res.status(500).json({
    success: false,
    error: {
      code:    'INTERNAL_ERROR',
      message: process.env.NODE_ENV === 'production'
        ? 'An unexpected error occurred'
        : err.message,
    },
  });
};

/**
 * Helper to create a named error with an HTTP status.
 *
 * @param {string} name    - Error name (e.g. 'NotFoundError')
 * @param {string} message - Human-readable description
 * @param {number} status  - HTTP status code
 * @returns {Error}
 */
const createError = (name, message, status) => {
  const err  = new Error(message);
  err.name   = name;
  err.status = status;
  return err;
};

const NotFoundError    = (msg) => createError('NotFoundError', msg || 'Not found', 404);
const UnauthorizedError = (msg) => createError('UnauthorizedError', msg || 'Unauthorized', 401);

module.exports = errorHandler;
module.exports.NotFoundError     = NotFoundError;
module.exports.UnauthorizedError = UnauthorizedError;
