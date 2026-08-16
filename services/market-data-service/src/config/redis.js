import { createClient } from 'redis';

let redisClient = null;
let redisAvailable = false;

export const isRedisAvailable = () => redisAvailable && redisClient?.isReady;

export const connectRedis = async () => {
  const url = process.env.REDIS_URL || 'redis://localhost:6379';
  try {
    redisClient = createClient({ url });
    redisClient.on('error', (err) => {
      console.warn('[MarketData] Redis error:', err.message);
      redisAvailable = false;
    });
    await redisClient.connect();
    redisAvailable = true;
    console.log('[MarketData] Redis connected');
  } catch (err) {
    console.warn('[MarketData] Redis unavailable, continuing without cache:', err.message);
    redisAvailable = false;
    redisClient = null;
  }
  return redisClient;
};

export const getRedis = () => redisClient;

export const cacheMarketData = async (symbol, data) => {
  if (!isRedisAvailable()) return;
  try {
    await redisClient.setEx(`market:${symbol}`, 30, JSON.stringify(data));
    await redisClient.hSet('market:all', symbol, JSON.stringify(data));
  } catch (err) {
    console.warn('[MarketData] Cache write failed:', err.message);
  }
};

export const getCachedMarketData = async (symbol) => {
  if (!isRedisAvailable()) return null;
  try {
    const data = await redisClient.get(`market:${symbol}`);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
};

export const getAllCachedMarketData = async () => {
  if (!isRedisAvailable()) return {};
  try {
    const all = await redisClient.hGetAll('market:all');
    const result = {};
    for (const [symbol, data] of Object.entries(all)) {
      result[symbol] = JSON.parse(data);
    }
    return result;
  } catch {
    return {};
  }
};

export const cacheRecentTrades = async (symbol, trades) => {
  if (!isRedisAvailable()) return;
  try {
    await redisClient.setEx(`trades:${symbol}`, 60, JSON.stringify(trades));
  } catch (err) {
    console.warn('[MarketData] Trades cache write failed:', err.message);
  }
};

export const getCachedRecentTrades = async (symbol) => {
  if (!isRedisAvailable()) return [];
  try {
    const data = await redisClient.get(`trades:${symbol}`);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};
