import mongoose from 'mongoose';
import { INITIAL_CASH } from '@stock-sim/shared';

const holdingSchema = new mongoose.Schema(
  {
    symbol: { type: String, required: true, uppercase: true },
    quantity: { type: Number, required: true, min: 0 },
    avgPrice: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const portfolioSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true, index: true },
    cashBalance: { type: Number, default: INITIAL_CASH, min: 0 },
    holdings: [holdingSchema],
    totalInvested: { type: Number, default: 0 },
    realizedPnL: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Portfolio = mongoose.model('Portfolio', portfolioSchema);

const tradeHistorySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    tradeId: { type: String, required: true, unique: true },
    orderId: { type: String, required: true },
    symbol: { type: String, required: true, uppercase: true },
    type: { type: String, enum: ['BUY', 'SELL'], required: true },
    quantity: { type: Number, required: true },
    price: { type: Number, required: true },
    totalAmount: { type: Number, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export const TradeHistory = mongoose.model('TradeHistory', tradeHistorySchema);
