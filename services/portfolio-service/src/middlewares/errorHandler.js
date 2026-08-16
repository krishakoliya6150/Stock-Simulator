import { AppError } from '@stock-sim/shared';

export const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    error: { message: err.isOperational ? err.message : 'Internal server error', code: err.code || 'INTERNAL_ERROR' },
  });
};

export const requestLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[Portfolio] ${req.method} ${req.originalUrl} ${res.statusCode} - ${Date.now() - start}ms`);
  });
  next();
};
