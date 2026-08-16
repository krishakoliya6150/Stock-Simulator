import { createConsumer, parseMessage, KAFKA_TOPICS } from '@stock-sim/shared';
import * as orderService from '../services/orderService.js';

let consumer = null;

export const startTradeConsumer = async () => {
  consumer = await createConsumer('order-service-group', [KAFKA_TOPICS.TRADE_EXECUTED]);

  if (!consumer) {
    console.warn('[Order] Kafka consumer unavailable, trade updates via HTTP fallback only');
    return;
  }

  await consumer.run({
    eachMessage: async ({ message }) => {
      const trade = parseMessage(message);
      if (!trade) return;

      try {
        await orderService.processTrade(trade);
      } catch (err) {
        console.error('[Order] Failed to update order from trade:', err.message);
      }
    },
  });

  console.log('[Order] Kafka consumer started for trade-executed');
};
