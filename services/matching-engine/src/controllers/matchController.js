import { asyncHandler } from '@stock-sim/shared';
import { handleNewOrder, handleCancelOrder } from '../kafka/consumer.js';

export const matchOrder = asyncHandler(async (req, res) => {
  const trades = await handleNewOrder(req.body);
  res.json({ success: true, data: { trades } });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const removed = await handleCancelOrder(req.body);
  res.json({ success: true, data: { removed: !!removed } });
});
