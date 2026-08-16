import jwt from 'jsonwebtoken';
import axios from 'axios';
import { AppError } from '@stock-sim/shared';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';
const AUTH_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:3001';
const COOKIE_NAME = process.env.COOKIE_NAME || 'stock_sim_token';

export const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies?.[COOKIE_NAME] || req.headers.authorization?.replace('Bearer ', '');
    if (!token) throw new AppError('Authentication required', 401, 'UNAUTHORIZED');

    const decoded = jwt.verify(token, JWT_SECRET);
    req.userId = decoded.userId;
    req.headers['x-user-id'] = decoded.userId;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError('Invalid or expired token', 401, 'INVALID_TOKEN'));
    }
    next(err);
  }
};

export const optionalAuth = (req, res, next) => {
  const token = req.cookies?.[COOKIE_NAME];
  if (token) {
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.userId = decoded.userId;
      req.headers['x-user-id'] = decoded.userId;
    } catch {
      // ignore
    }
  }
  next();
};

export const requestLogger = (req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    console.log(`[Gateway] ${req.method} ${req.originalUrl} ${res.statusCode} - ${Date.now() - start}ms`);
  });
  next();
};

export const errorHandler = (err, req, res, _next) => {
  const statusCode = err.statusCode || err.response?.status || 500;
  const message = err.isOperational
    ? err.message
    : err.response?.data?.error?.message || 'Internal server error';

  res.status(statusCode).json({
    success: false,
    error: { message, code: err.code || err.response?.data?.error?.code || 'INTERNAL_ERROR' },
  });
};

export const initPortfolioOnRegister = async (userId) => {
  const PORTFOLIO_URL = process.env.PORTFOLIO_SERVICE_URL || 'http://localhost:3002';
  try {
    await axios.post(`${PORTFOLIO_URL}/api/portfolio/init`, { userId });
  } catch (err) {
    console.error('[Gateway] Failed to init portfolio:', err.message);
  }
};
