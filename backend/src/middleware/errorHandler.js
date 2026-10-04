import { env } from '../config/env.js';

export function notFound(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, req, res, next) {
  const status = err.status || 500;

  if (status >= 500) console.error(err);

  res.status(status).json({
    message: status >= 500 && env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
}