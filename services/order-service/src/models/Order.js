import mongoose from 'mongoose';
import { ORDER_STATUS, ORDER_TYPES } from '@stock-sim/shared';

const orderSchema = new mongoose.Schema(
  {
    orderId: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    symbol: { type: String, required: true, uppercase: true },
    type: { type: String, enum: Object.values(ORDER_TYPES), required: true },
    quantity: { type: Number, required: true, min: 1 },
    filledQuantity: { type: Number, default: 0 },
    price: { type: Number, required: true, min: 0.01 },
    status: { type: String, enum: Object.values(ORDER_STATUS), default: ORDER_STATUS.PENDING },
    averageFillPrice: { type: Number, default: 0 },
  },
  { timestamps: true }
);

orderSchema.index({ userId: 1, status: 1 });
orderSchema.index({ symbol: 1, type: 1, status: 1 });

export const Order = mongoose.model('Order', orderSchema);
