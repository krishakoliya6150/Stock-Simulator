import { createClient } from 'redis';

let redisClient = null;
let redisAvailable = false;

export const isRedisAvailable = () => redisAvailable && redisClient?.isReady;

export const connectRedis = async () => {
  const url = process.env.REDIS_URL || 'redis://localhost:6379';
  try {
    redisClient = createClient({ url });
    redisClient.on('error', (err) => {
      console.warn('[Auth] Redis error:', err.message);
      redisAvailable = false;
    });
    await redisClient.connect();
    redisAvailable = true;
    console.log('[Auth] Redis connected');
  } catch (err) {
    console.warn('[Auth] Redis unavailable, continuing without session store:', err.message);
    redisAvailable = false;
    redisClient = null;
  }
  return redisClient;
};

export const getRedis = () => redisClient;

export const setSession = async (userId, token, ttlSeconds = 604800) => {
  if (!isRedisAvailable()) return;
  try {
    await redisClient.setEx(`session:${userId}`, ttlSeconds, token);
  } catch (err) {
    console.warn('[Auth] Failed to save session:', err.message);
  }
};

export const deleteSession = async (userId) => {
  if (!isRedisAvailable()) return;
  try {
    await redisClient.del(`session:${userId}`);
  } catch (err) {
    console.warn('[Auth] Failed to delete session:', err.message);
  }
};

export const getSession = async (userId) => {
  if (!isRedisAvailable()) return null;
  try {
    return await redisClient.get(`session:${userId}`);
  } catch {
    return null;
  }
};
