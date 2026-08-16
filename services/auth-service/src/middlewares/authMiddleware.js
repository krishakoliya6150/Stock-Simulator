import jwt from 'jsonwebtoken';
import { AppError } from '@stock-sim/shared';
import { getSession } from '../config/redis.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

export const authenticate = async (req, res, next) => {
  try {
    const token = req.cookies?.[process.env.COOKIE_NAME || 'stock_sim_token'] ||
      req.headers.authorization?.replace('Bearer ', '');

    if (!token) throw new AppError('Authentication required', 401, 'UNAUTHORIZED');

    const decoded = jwt.verify(token, JWT_SECRET);
    const session = await getSession(decoded.userId);
    if (!session || session !== token) {
      throw new AppError('Session expired', 401, 'SESSION_EXPIRED');
    }

    req.userId = decoded.userId;
    req.token = token;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new AppError('Invalid or expired token', 401, 'INVALID_TOKEN'));
    }
    next(err);
  }
};

export const optionalAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.[process.env.COOKIE_NAME || 'stock_sim_token'];
    if (token) {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.userId = decoded.userId;
    }
  } catch {
    // ignore
  }
  next();
};
