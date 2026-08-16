import { createClient } from 'redis';
import rateLimit from 'express-rate-limit';

let redisClient = null;
let redisAvailable = false;

export const isRedisAvailable = () => redisAvailable && redisClient?.isReady;

export const connectRedis = async () => {
  const url = process.env.REDIS_URL || 'redis://localhost:6379';
  try {
    redisClient = createClient({ url });
    redisClient.on('error', (err) => {
      console.warn('[Gateway] Redis error:', err.message);
      redisAvailable = false;
    });
    await redisClient.connect();
    redisAvailable = true;
    console.log('[Gateway] Redis connected');
  } catch (err) {
    console.warn('[Gateway] Redis unavailable, continuing without rate-limit store:', err.message);
    redisAvailable = false;
    redisClient = null;
  }
  return redisClient;
};

export const createRateLimiter = () => {
  return rateLimit({
    windowMs: 60 * 1000,
    max: 100,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, error: { message: 'Too many requests', code: 'RATE_LIMIT' } },
    skip: (req) => req.path === '/health' || !isRedisAvailable(),
  });
};

export const getRedis = () => redisClient;
