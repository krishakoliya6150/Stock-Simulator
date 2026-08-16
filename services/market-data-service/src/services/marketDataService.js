import axios from 'axios';
import { STOCKS, createProducer, publishEvent, isStubProducer, KAFKA_TOPICS } from '@stock-sim/shared';
import { MarketData, RecentTrade } from '../models/MarketData.js';
import {
  cacheMarketData,
  getCachedMarketData,
  getAllCachedMarketData,
  cacheRecentTrades,
  getCachedRecentTrades,
} from '../config/redis.js';

const AUTH_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:3001';

let producer = null;

export const initKafka = async () => {
  producer = await createProducer('market-data-service');
};

export const seedMarketData = async () => {
  for (const stock of STOCKS) {
    const existing = await MarketData.findOne({ symbol: stock.symbol });
    if (!existing) {
      const data = {
        symbol: stock.symbol,
        name: stock.name,
        currentPrice: stock.basePrice,
        openPrice: stock.basePrice,
        high: stock.basePrice,
        low: stock.basePrice,
        volume: 0,
        change: 0,
        changePercent: 0,
      };
      await MarketData.create(data);
      await cacheMarketData(stock.symbol, data);
    }
  }
  console.log('[MarketData] Market data seeded');
};

export const processTrade = async (trade) => {
  const { tradeId, symbol, price, quantity, timestamp } = trade;

  let market = await MarketData.findOne({ symbol });
  if (!market) {
    const stock = STOCKS.find((s) => s.symbol === symbol);
    market = await MarketData.create({
      symbol,
      name: stock?.name || symbol,
      currentPrice: price,
      openPrice: price,
      high: price,
      low: price,
      volume: quantity,
    });
  } else {
    market.currentPrice = price;
    market.high = Math.max(market.high, price);
    market.low = Math.min(market.low, price);
    market.volume += quantity;
    market.change = price - market.openPrice;
    market.changePercent = market.openPrice > 0 ? ((market.change / market.openPrice) * 100) : 0;
    market.lastTradeAt = timestamp || new Date();
    await market.save();
  }

  const marketSnapshot = market.toObject();
  await cacheMarketData(symbol, marketSnapshot);

  await RecentTrade.create({ tradeId, symbol, price, quantity, timestamp: timestamp || new Date() });

  const recentTrades = await RecentTrade.find({ symbol }).sort({ timestamp: -1 }).limit(50);
  await cacheRecentTrades(symbol, recentTrades);

  const marketEvent = {
    symbol,
    ...marketSnapshot,
    timestamp: new Date().toISOString(),
  };
  try {
    if (producer && !isStubProducer(producer)) {
      await publishEvent(producer, KAFKA_TOPICS.MARKET_UPDATED, symbol, marketEvent);
    }
  } catch (err) {
    console.warn('[MarketData] Kafka publish failed:', err.message);
  }

  await checkPriceAlerts(symbol, price);
};

const checkPriceAlerts = async (symbol, currentPrice) => {
  try {
    // Price alerts checked via notification service consuming market-updated
  } catch (err) {
    console.error('[MarketData] Price alert check failed:', err.message);
  }
};

export const getMarketOverview = async () => {
  const cached = await getAllCachedMarketData();
  if (Object.keys(cached).length > 0) return Object.values(cached);

  const all = await MarketData.find().sort({ symbol: 1 });
  for (const m of all) {
    await cacheMarketData(m.symbol, m.toObject());
  }
  return all;
};

export const getStockData = async (symbol) => {
  const sym = symbol.toUpperCase();
  const cached = await getCachedMarketData(sym);
  if (cached) return cached;

  const market = await MarketData.findOne({ symbol: sym });
  if (!market) return null;

  await cacheMarketData(sym, market.toObject());
  return market;
};

export const getRecentTrades = async (symbol, limit = 20) => {
  const sym = symbol.toUpperCase();
  const cached = await getCachedRecentTrades(sym);
  if (cached.length) return cached.slice(0, limit);

  return RecentTrade.find({ symbol: sym }).sort({ timestamp: -1 }).limit(limit);
};

export const getMarketStats = async () => {
  const all = await getMarketOverview();
  const totalVolume = all.reduce((sum, s) => sum + (s.volume || 0), 0);
  const gainers = [...all].filter((s) => s.change > 0).sort((a, b) => b.changePercent - a.changePercent).slice(0, 3);
  const losers = [...all].filter((s) => s.change < 0).sort((a, b) => a.changePercent - b.changePercent).slice(0, 3);

  return { totalStocks: all.length, totalVolume, gainers, losers, stocks: all };
};

export const getProducer = () => producer;
