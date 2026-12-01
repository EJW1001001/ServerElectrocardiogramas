/**
 * Global Express Error Handling Middleware.
 * Client errors (4xx) return their message; unexpected errors return a
 * generic message in production so internal details are not leaked.
 */
function errorHandler(err, req, res, next) { // eslint-disable-line no-unused-vars
  let statusCode = err.status || err.statusCode || 500;
  if (err.name === 'MulterError') statusCode = 400;

  if (statusCode >= 500) {
    console.error('[Error Handler] Caught exception:', err);
  }

  const isDev = process.env.NODE_ENV === 'development';
  const message = statusCode < 500 || isDev ? (err.message || 'Error') : 'Internal Server Error';

  res.status(statusCode).json({
    success: false,
    status: statusCode,
    message,
    stack: isDev ? err.stack : undefined
  });
}

module.exports = errorHandler;
