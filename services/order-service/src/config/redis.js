import { createClient } from 'redis';

let redisClient = null;
let redisAvailable = false;

export const isRedisAvailable = () => redisAvailable && redisClient?.isReady;

export const connectRedis = async () => {
  const url = process.env.REDIS_URL || 'redis://localhost:6379';
  try {
    redisClient = createClient({ url });
    redisClient.on('error', (err) => {
      console.warn('[Order] Redis error:', err.message);
      redisAvailable = false;
    });
    await redisClient.connect();
    redisAvailable = true;
    console.log('[Order] Redis connected');
  } catch (err) {
    console.warn('[Order] Redis unavailable, continuing without cache:', err.message);
    redisAvailable = false;
    redisClient = null;
  }
  return redisClient;
};

export const getRedis = () => redisClient;

export const cacheActiveOrders = async (userId, orders) => {
  if (!isRedisAvailable()) return;
  try {
    await redisClient.setEx(`active-orders:${userId}`, 30, JSON.stringify(orders));
  } catch (err) {
    console.warn('[Order] Cache write failed:', err.message);
  }
};

export const getCachedActiveOrders = async (userId) => {
  if (!isRedisAvailable()) return null;
  try {
    const data = await redisClient.get(`active-orders:${userId}`);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const invalidateOrderCache = async (userId) => {
  if (!isRedisAvailable()) return;
  try {
    await redisClient.del(`active-orders:${userId}`);
  } catch (err) {
    console.warn('[Order] Cache invalidation failed:', err.message);
  }
};
