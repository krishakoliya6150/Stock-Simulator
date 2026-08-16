import { createConsumer, parseMessage, KAFKA_TOPICS } from '@stock-sim/shared';
import * as marketDataService from '../services/marketDataService.js';

let consumer = null;

export const startTradeConsumer = async () => {
  consumer = await createConsumer('market-data-service-group', [KAFKA_TOPICS.TRADE_EXECUTED]);

  await consumer.run({
    eachMessage: async ({ message }) => {
      const trade = parseMessage(message);
      if (!trade) return;

      try {
        await marketDataService.processTrade(trade);
        console.log(`[MarketData] Updated ${trade.symbol} @ ₹${trade.price}`);
      } catch (err) {
        console.error('[MarketData] Failed to process trade:', err.message);
      }
    },
  });

  console.log('[MarketData] Kafka consumer started for trade-executed');
};
