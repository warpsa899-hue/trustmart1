// src/middlewares/errorHandler.js
function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route ${req.originalUrl} not found` });
}

function errorHandler(err, req, res, _next) {
  const status = err.status || err.statusCode || 500;
  const isProd = process.env.NODE_ENV === 'production';

  const payload = {
    message: err.message || 'Internal server error',
    ...(err.errors && { errors: err.errors }),
    ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
  };

  // Basic logging
  // eslint-disable-next-line no-console
  console.error(err);

  res.status(status).json(payload);
}

module.exports = { notFoundHandler, errorHandler };
