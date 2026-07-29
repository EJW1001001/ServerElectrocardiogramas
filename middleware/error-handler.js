/**
 * Global Express Error Handling Middleware.
 */
function errorHandler(err, req, res, next) {
  console.error('[Error Handler] Caught exception:', err);

  const statusCode = err.status || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    status: statusCode,
    message: message,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
  });
}

module.exports = errorHandler;
