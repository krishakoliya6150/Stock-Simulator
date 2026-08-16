import { AppError } from '@stock-sim/shared';

export const extractUserId = (req, res, next) => {
  const userId = req.headers['x-user-id'];
  if (!userId) return next(new AppError('User ID required', 401, 'UNAUTHORIZED'));
  req.userId = userId;
  next();
};

export const errorHandler = (err, req, res, _next) => {
  res.status(err.statusCode || 500).json({
    success: false,
    error: { message: err.isOperational ? err.message : 'Internal server error', code: err.code || 'INTERNAL_ERROR' },
  });
};

export const requestLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[Order] ${req.method} ${req.originalUrl} ${res.statusCode} - ${Date.now() - start}ms`);
  });
  next();
};
