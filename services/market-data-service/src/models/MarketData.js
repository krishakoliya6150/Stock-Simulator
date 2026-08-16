import mongoose from 'mongoose';

const marketDataSchema = new mongoose.Schema(
  {
    symbol: { type: String, required: true, unique: true, uppercase: true },
    name: { type: String, required: true },
    currentPrice: { type: Number, required: true },
    openPrice: { type: Number, required: true },
    high: { type: Number, required: true },
    low: { type: Number, required: true },
    volume: { type: Number, default: 0 },
    change: { type: Number, default: 0 },
    changePercent: { type: Number, default: 0 },
    lastTradeAt: { type: Date },
  },
  { timestamps: true }
);

export const MarketData = mongoose.model('MarketData', marketDataSchema);

const recentTradeSchema = new mongoose.Schema(
  {
    tradeId: { type: String, required: true },
    symbol: { type: String, required: true, uppercase: true, index: true },
    price: { type: Number, required: true },
    quantity: { type: Number, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const RecentTrade = mongoose.model('RecentTrade', recentTradeSchema);
