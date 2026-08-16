import { createClient } from 'redis';

let redisClient = null;
let redisAvailable = false;

export const isRedisAvailable = () => redisAvailable && redisClient?.isReady;

export const connectRedis = async () => {
  const url = process.env.REDIS_URL || 'redis://localhost:6379';
  try {
    redisClient = createClient({ url });
    redisClient.on('error', (err) => {
      console.warn('[Portfolio] Redis error:', err.message);
      redisAvailable = false;
    });
    await redisClient.connect();
    redisAvailable = true;
    console.log('[Portfolio] Redis connected');
  } catch (err) {
    console.warn('[Portfolio] Redis unavailable, continuing without cache:', err.message);
    redisAvailable = false;
    redisClient = null;
  }
  return redisClient;
};

export const getRedis = () => redisClient;

export const cachePortfolio = async (userId, data) => {
  if (!isRedisAvailable()) return;
  try {
    await redisClient.setEx(`portfolio:${userId}`, 60, JSON.stringify(data));
  } catch (err) {
    console.warn('[Portfolio] Cache write failed:', err.message);
  }
};

export const getCachedPortfolio = async (userId) => {
  if (!isRedisAvailable()) return null;
  try {
    const data = await redisClient.get(`portfolio:${userId}`);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const invalidatePortfolioCache = async (userId) => {
  if (!isRedisAvailable()) return;
  try {
    await redisClient.del(`portfolio:${userId}`);
  } catch (err) {
    console.warn('[Portfolio] Cache invalidation failed:', err.message);
  }
};
