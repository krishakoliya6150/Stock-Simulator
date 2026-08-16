import { createClient } from 'redis';

let redisClient = null;
let redisAvailable = false;

export const isRedisAvailable = () => redisAvailable && redisClient?.isReady;

export const connectRedis = async () => {
  const url = process.env.REDIS_URL || 'redis://localhost:6379';
  try {
    redisClient = createClient({ url });
    redisClient.on('error', (err) => {
      console.warn('[Matching] Redis error:', err.message);
      redisAvailable = false;
    });
    await redisClient.connect();
    redisAvailable = true;
    console.log('[Matching] Redis connected');
  } catch (err) {
    console.warn('[Matching] Redis unavailable, continuing without cache:', err.message);
    redisAvailable = false;
    redisClient = null;
  }
  return redisClient;
};

export const getRedis = () => redisClient;

export const cacheOrderBook = async (symbol, orderBook) => {
  if (!isRedisAvailable()) return;
  try {
    await redisClient.setEx(`orderbook:${symbol}`, 10, JSON.stringify(orderBook));
  } catch (err) {
    console.warn('[Matching] Order book cache write failed:', err.message);
  }
};

export const getCachedOrderBook = async (symbol) => {
  if (!isRedisAvailable()) return null;
  try {
    const data = await redisClient.get(`orderbook:${symbol}`);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const getAllOrderBooks = async () => {
  if (!isRedisAvailable()) return {};
  try {
    const keys = await redisClient.keys('orderbook:*');
    const books = {};
    for (const key of keys) {
      const symbol = key.replace('orderbook:', '');
      const data = await redisClient.get(key);
      if (data) books[symbol] = JSON.parse(data);
    }
    return books;
  } catch {
    return {};
  }
};
