import { asyncHandler } from '@stock-sim/shared';
import { getEngine } from '../kafka/consumer.js';
import { getCachedOrderBook, getAllOrderBooks } from '../config/redis.js';

export const getOrderBook = asyncHandler(async (req, res) => {
  const symbol = req.params.symbol.toUpperCase();
  const depth = parseInt(req.query.depth) || 10;

  const cached = await getCachedOrderBook(symbol);
  const snapshot = cached || getEngine().getOrderBookSnapshot(symbol, depth);

  res.json({ success: true, data: snapshot });
});

export const getAllOrderBooksHandler = asyncHandler(async (_req, res) => {
  const cached = await getAllOrderBooks();
  const live = getEngine().getAllSnapshots(5);
  const merged = { ...live, ...cached };
  res.json({ success: true, data: merged });
});
