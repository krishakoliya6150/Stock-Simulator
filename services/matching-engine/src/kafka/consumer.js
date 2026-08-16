import axios from 'axios';
import {
  createConsumer,
  createProducer,
  parseMessage,
  publishEvent,
  generateTradeId,
  isStubProducer,
  KAFKA_TOPICS,
} from '@stock-sim/shared';
import { MatchingEngine } from '../services/orderBook.js';
import { cacheOrderBook } from '../config/redis.js';

const PORTFOLIO_URL = process.env.PORTFOLIO_SERVICE_URL || 'http://localhost:3002';
const MARKET_URL = process.env.MARKET_DATA_SERVICE_URL || 'http://localhost:3005';
const ORDER_URL = process.env.ORDER_SERVICE_URL || 'http://localhost:3003';
const NOTIFICATION_URL = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:3006';

const engine = new MatchingEngine();
let producer = null;
let consumer = null;

export const getEngine = () => engine;

export const getProducer = () => producer;

const propagateTradeViaHttp = async (tradeEvent) => {
  await Promise.allSettled([
    axios.post(`${PORTFOLIO_URL}/api/portfolio/process-trade`, tradeEvent),
    axios.post(`${MARKET_URL}/api/market/process-trade`, tradeEvent),
    axios.post(`${ORDER_URL}/api/orders/process-trade`, tradeEvent),
    axios.post(`${NOTIFICATION_URL}/api/notify/trade`, tradeEvent),
  ]);
};

const publishTrade = async (tradeEvent) => {
  try {
    if (producer && !isStubProducer(producer)) {
      await publishEvent(producer, KAFKA_TOPICS.TRADE_EXECUTED, tradeEvent.tradeId, tradeEvent);
    } else {
      await propagateTradeViaHttp(tradeEvent);
    }
  } catch (err) {
    console.warn('[Matching] Kafka publish failed, using HTTP fallback:', err.message);
    await propagateTradeViaHttp(tradeEvent);
  }
};

export const handleNewOrder = async (order) => {
  const trades = engine.processOrder(order);

  const snapshot = engine.getOrderBookSnapshot(order.symbol);
  await cacheOrderBook(order.symbol, snapshot);

  // Always broadcast orderbook update (HTTP fallback when Kafka is unavailable)
  try {
    await axios.post(`${NOTIFICATION_URL}/api/notify/orderbook`, snapshot);
  } catch {
    // non-critical
  }

  const tradeEvents = [];
  for (const trade of trades) {
    const tradeEvent = {
      tradeId: generateTradeId(),
      ...trade,
    };
    await publishTrade(tradeEvent);
    tradeEvents.push(tradeEvent);
    console.log(
      `[Matching] Trade executed: ${tradeEvent.tradeId} ${trade.quantity}x${order.symbol} @ ₹${trade.price}`
    );
  }

  if (trades.length === 0) {
    console.log(`[Matching] Order ${order.orderId} added to book (${order.type} ${order.quantity}@${order.price})`);
  }

  return tradeEvents;
};

export const handleCancelOrder = async (data) => {
  const removed = engine.cancelOrder(data.orderId, data.symbol);
  if (removed) {
    const snapshot = engine.getOrderBookSnapshot(data.symbol);
    await cacheOrderBook(data.symbol, snapshot);
    console.log(`[Matching] Order ${data.orderId} removed from book`);
  }
  return removed;
};

export const startMatchingEngine = async () => {
  producer = await createProducer('matching-engine');

  consumer = await createConsumer('matching-engine-group', [
    KAFKA_TOPICS.ORDERS_CREATED,
    KAFKA_TOPICS.ORDERS_CANCELLED,
  ]);

  if (!consumer) {
    console.warn('[Matching Engine] Kafka consumer unavailable, using HTTP /api/match only');
    return;
  }

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      const data = parseMessage(message);
      if (!data) return;

      try {
        if (topic === KAFKA_TOPICS.ORDERS_CREATED) {
          await handleNewOrder(data);
        } else if (topic === KAFKA_TOPICS.ORDERS_CANCELLED) {
          await handleCancelOrder(data);
        }
      } catch (err) {
        console.error('[Matching] Error processing message:', err.message);
      }
    },
  });

  console.log('[Matching Engine] Started consuming orders-created & orders-cancelled');
};
