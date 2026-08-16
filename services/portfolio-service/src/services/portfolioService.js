import { AppError, INITIAL_HOLDINGS } from '@stock-sim/shared';
import { Portfolio, TradeHistory } from '../models/Portfolio.js';
import { cachePortfolio, getCachedPortfolio, invalidatePortfolioCache } from '../config/redis.js';

export const getOrCreatePortfolio = async (userId) => {
  let portfolio = await Portfolio.findOne({ userId });
  if (!portfolio) {
    // Brand new user — create with starter cash + holdings
    portfolio = await Portfolio.create({
      userId,
      holdings: INITIAL_HOLDINGS.map((h) => ({ ...h })),
    });
  } else if (!portfolio.holdings || portfolio.holdings.length === 0) {
    // Existing user who registered before the seeding fix — patch them now
    portfolio.holdings = INITIAL_HOLDINGS.map((h) => ({ ...h }));
    await portfolio.save();
    await invalidatePortfolioCache(userId.toString());
  }
  return portfolio;
};

export const getPortfolio = async (userId, marketPrices = {}) => {
  // Check cache first but skip it if it has empty holdings (stale pre-seed data)
  const cached = await getCachedPortfolio(userId);
  if (cached && cached.holdings && cached.holdings.length > 0) return cached;

  // If cache was empty or missing, always go to DB (also patches empty portfolios)
  const portfolio = await getOrCreatePortfolio(userId);

  let holdingsValue = 0;
  let unrealizedPnL = 0;

  const enrichedHoldings = portfolio.holdings.map((h) => {
    const currentPrice = marketPrices[h.symbol] || h.avgPrice;
    const marketValue = h.quantity * currentPrice;
    const costBasis = h.quantity * h.avgPrice;
    const pnl = marketValue - costBasis;
    holdingsValue += marketValue;
    unrealizedPnL += pnl;
    return {
      symbol: h.symbol,
      quantity: h.quantity,
      avgPrice: h.avgPrice,
      currentPrice,
      marketValue,
      pnl,
      pnlPercent: costBasis > 0 ? ((pnl / costBasis) * 100).toFixed(2) : '0.00',
    };
  });

  const result = {
    userId: portfolio.userId,
    cashBalance: portfolio.cashBalance,
    holdings: enrichedHoldings,
    holdingsValue,
    totalValue: portfolio.cashBalance + holdingsValue,
    unrealizedPnL,
    realizedPnL: portfolio.realizedPnL,
    totalPnL: portfolio.realizedPnL + unrealizedPnL,
  };

  await cachePortfolio(userId, result);
  return result;
};

export const processTradeExecution = async (trade) => {
  const { tradeId, buyOrder, sellOrder, symbol, quantity, price, timestamp } = trade;

  const buyers = buyOrder ? [{ userId: buyOrder.userId, orderId: buyOrder.orderId, type: 'BUY' }] : [];
  const sellers = sellOrder ? [{ userId: sellOrder.userId, orderId: sellOrder.orderId, type: 'SELL' }] : [];

  for (const party of [...buyers, ...sellers]) {
    const portfolio = await getOrCreatePortfolio(party.userId);
    const totalAmount = quantity * price;

    if (party.type === 'BUY') {
      if (portfolio.cashBalance < totalAmount) {
        console.warn(`[Portfolio] Insufficient funds for user ${party.userId}, skipping`);
        continue;
      }
      portfolio.cashBalance -= totalAmount;

      const existing = portfolio.holdings.find((h) => h.symbol === symbol);
      if (existing) {
        const totalQty = existing.quantity + quantity;
        existing.avgPrice = (existing.quantity * existing.avgPrice + totalAmount) / totalQty;
        existing.quantity = totalQty;
      } else {
        portfolio.holdings.push({ symbol, quantity, avgPrice: price });
      }
      portfolio.totalInvested += totalAmount;
    } else {
      const holding = portfolio.holdings.find((h) => h.symbol === symbol);
      if (!holding || holding.quantity < quantity) {
        console.warn(`[Portfolio] Insufficient holdings for user ${party.userId}, skipping`);
        continue;
      }

      const realizedGain = (price - holding.avgPrice) * quantity;
      portfolio.realizedPnL += realizedGain;
      portfolio.cashBalance += totalAmount;
      holding.quantity -= quantity;

      if (holding.quantity === 0) {
        portfolio.holdings = portfolio.holdings.filter((h) => h.symbol !== symbol);
      }
    }

    await portfolio.save();
    await invalidatePortfolioCache(party.userId.toString());

    await TradeHistory.create({
      userId: party.userId,
      tradeId: `${tradeId}-${party.type}`,
      orderId: party.orderId,
      symbol,
      type: party.type,
      quantity,
      price,
      totalAmount,
      timestamp: timestamp || new Date(),
    });
  }
};

export const getTradeHistory = async (userId, { page = 1, limit = 20 } = {}) => {
  const skip = (page - 1) * limit;
  const [trades, total] = await Promise.all([
    TradeHistory.find({ userId }).sort({ timestamp: -1 }).skip(skip).limit(limit),
    TradeHistory.countDocuments({ userId }),
  ]);

  return {
    trades,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  };
};

export const validateBuyOrder = async (userId, quantity, price) => {
  const portfolio = await getOrCreatePortfolio(userId);
  const required = quantity * price;
  if (portfolio.cashBalance < required) {
    throw new AppError(
      `Insufficient funds. Required: ₹${required.toFixed(2)}, Available: ₹${portfolio.cashBalance.toFixed(2)}`,
      400,
      'INSUFFICIENT_FUNDS'
    );
  }
  return { cashBalance: portfolio.cashBalance, required };
};

export const validateSellOrder = async (userId, symbol, quantity) => {
  const portfolio = await getOrCreatePortfolio(userId);
  const holding = portfolio.holdings.find((h) => h.symbol === symbol.toUpperCase());
  if (!holding || holding.quantity < quantity) {
    const available = holding?.quantity || 0;
    throw new AppError(
      `Insufficient holdings. Required: ${quantity}, Available: ${available}`,
      400,
      'INSUFFICIENT_HOLDINGS'
    );
  }
  return { available: holding.quantity };
};

export const reserveFunds = async (userId, amount) => {
  const portfolio = await getOrCreatePortfolio(userId);
  if (portfolio.cashBalance < amount) {
    throw new AppError('Insufficient funds', 400, 'INSUFFICIENT_FUNDS');
  }
  portfolio.cashBalance -= amount;
  await portfolio.save();
  await invalidatePortfolioCache(userId);
  return portfolio.cashBalance;
};

export const releaseFunds = async (userId, amount) => {
  const portfolio = await getOrCreatePortfolio(userId);
  portfolio.cashBalance += amount;
  await portfolio.save();
  await invalidatePortfolioCache(userId);
};

// One-time migration: give starter holdings to every existing user with an empty portfolio
export const seedAllEmptyPortfolios = async () => {
  const empty = await Portfolio.find({ $or: [{ holdings: { $size: 0 } }, { holdings: { $exists: false } }] });
  let count = 0;
  for (const portfolio of empty) {
    portfolio.holdings = INITIAL_HOLDINGS.map((h) => ({ ...h }));
    await portfolio.save();
    await invalidatePortfolioCache(portfolio.userId.toString());
    count++;
  }
  console.log(`[Portfolio] Seeded holdings for ${count} existing users`);
  return count;
};
