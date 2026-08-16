import { asyncHandler } from '@stock-sim/shared';
import * as portfolioService from '../services/portfolioService.js';

export const getPortfolio = asyncHandler(async (req, res) => {
  const marketPrices = req.query.prices ? JSON.parse(req.query.prices) : {};
  const portfolio = await portfolioService.getPortfolio(req.params.userId, marketPrices);
  res.json({ success: true, data: portfolio });
});

export const getMyPortfolio = asyncHandler(async (req, res) => {
  const marketPrices = req.query.prices ? JSON.parse(req.query.prices) : {};
  const portfolio = await portfolioService.getPortfolio(req.userId, marketPrices);
  res.json({ success: true, data: portfolio });
});

export const getTradeHistory = asyncHandler(async (req, res) => {
  const userId = req.params.userId || req.userId;
  const result = await portfolioService.getTradeHistory(userId, {
    page: parseInt(req.query.page) || 1,
    limit: parseInt(req.query.limit) || 20,
  });
  res.json({ success: true, data: result });
});

export const validateBuy = asyncHandler(async (req, res) => {
  const { quantity, price } = req.body;
  const result = await portfolioService.validateBuyOrder(req.body.userId || req.userId, quantity, price);
  res.json({ success: true, data: result });
});

export const validateSell = asyncHandler(async (req, res) => {
  const { symbol, quantity } = req.body;
  const result = await portfolioService.validateSellOrder(req.body.userId || req.userId, symbol, quantity);
  res.json({ success: true, data: result });
});

export const initPortfolio = asyncHandler(async (req, res) => {
  const portfolio = await portfolioService.getOrCreatePortfolio(req.body.userId);
  res.status(201).json({ success: true, data: portfolio });
});

export const processTrade = asyncHandler(async (req, res) => {
  await portfolioService.processTradeExecution(req.body);
  res.json({ success: true, data: { processed: true } });
});

// Seeds starter holdings for ALL existing users who have empty holdings.
// Call once: POST /api/portfolio/seed-holdings
export const seedHoldings = asyncHandler(async (req, res) => {
  const count = await portfolioService.seedAllEmptyPortfolios();
  res.json({ success: true, data: { patched: count } });
});
