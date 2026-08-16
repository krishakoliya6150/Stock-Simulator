import { asyncHandler } from '@stock-sim/shared';
import * as marketDataService from '../services/marketDataService.js';

export const getOverview = asyncHandler(async (_req, res) => {
  const stocks = await marketDataService.getMarketOverview();
  res.json({ success: true, data: { stocks } });
});

export const getStock = asyncHandler(async (req, res) => {
  const stock = await marketDataService.getStockData(req.params.symbol);
  if (!stock) return res.status(404).json({ success: false, error: { message: 'Stock not found' } });
  res.json({ success: true, data: { stock } });
});

export const getRecentTrades = asyncHandler(async (req, res) => {
  const trades = await marketDataService.getRecentTrades(req.params.symbol, parseInt(req.query.limit) || 20);
  res.json({ success: true, data: { trades } });
});

export const getStats = asyncHandler(async (_req, res) => {
  const stats = await marketDataService.getMarketStats();
  res.json({ success: true, data: stats });
});

export const processTrade = asyncHandler(async (req, res) => {
  await marketDataService.processTrade(req.body);
  res.json({ success: true, data: { processed: true } });
});
