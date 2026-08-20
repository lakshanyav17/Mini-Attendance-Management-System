/**
 * Central error handler. Route handlers call next(err) on failure
 * instead of duplicating try/catch response logic everywhere.
 */
function errorHandler(err, req, res, next) {
  console.error(err);

  // Postgres unique-violation
  if (err.code === '23505') {
    return res.status(409).json({ success: false, message: 'Duplicate value violates a unique constraint.', detail: err.detail });
  }
  // Postgres foreign-key violation
  if (err.code === '23503') {
    return res.status(409).json({ success: false, message: 'This record is referenced elsewhere and cannot be modified/deleted.', detail: err.detail });
  }
  // Postgres check-constraint violation
  if (err.code === '23514') {
    return res.status(400).json({ success: false, message: 'Value failed a validation constraint.', detail: err.detail });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
  });
}

function notFound(req, res) {
  res.status(404).json({ success: false, message: `Route not found: ${req.method} ${req.originalUrl}` });
}

module.exports = { errorHandler, notFound };
