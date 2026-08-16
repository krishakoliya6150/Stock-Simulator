import { createConsumer, parseMessage, KAFKA_TOPICS } from '@stock-sim/shared';
import * as portfolioService from '../services/portfolioService.js';

let consumer = null;

export const startTradeConsumer = async () => {
  consumer = await createConsumer('portfolio-service-group', [KAFKA_TOPICS.TRADE_EXECUTED]);

  if (!consumer) {
    console.warn('[Portfolio] Kafka consumer unavailable, trade updates via HTTP fallback only');
    return;
  }

  await consumer.run({
    eachMessage: async ({ message }) => {
      const trade = parseMessage(message);
      if (!trade) return;

      try {
        await portfolioService.processTradeExecution(trade);
        console.log(`[Portfolio] Processed trade ${trade.tradeId}`);
      } catch (err) {
        console.error('[Portfolio] Failed to process trade:', err.message);
      }
    },
  });

  console.log('[Portfolio] Kafka consumer started for trade-executed');
};

export const stopConsumer = async () => {
  if (consumer) await consumer.disconnect();
};
