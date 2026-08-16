import axios from 'axios';
import {
  createConsumer,
  createProducer,
  parseMessage,
  publishEvent,
  KAFKA_TOPICS,
  NOTIFICATION_TYPES,
} from '@stock-sim/shared';

const AUTH_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:3001';
const MATCHING_URL = process.env.MATCHING_ENGINE_URL || 'http://localhost:3004';

let producer = null;
let io = null;

export const setSocketIO = (socketIO) => {
  io = socketIO;
};

export const initKafka = async () => {
  producer = await createProducer('notification-service');
};

const emitToUser = (userId, event, data) => {
  if (io) {
    io.to(`user:${userId}`).emit(event, data);
  }
};

const broadcast = (event, data) => {
  if (io) {
    io.emit(event, data);
  }
};

const sendNotification = async (userId, type, message, metadata = {}) => {
  const notification = {
    id: `NOTIF-${Date.now()}`,
    userId,
    type,
    message,
    metadata,
    timestamp: new Date().toISOString(),
    read: false,
  };

  await publishEvent(producer, KAFKA_TOPICS.NOTIFICATIONS, userId, notification);
  emitToUser(userId, 'notification', notification);
  return notification;
};

export const startConsumers = async () => {
  const consumer = await createConsumer('notification-service-group', [
    KAFKA_TOPICS.TRADE_EXECUTED,
    KAFKA_TOPICS.ORDERS_CANCELLED,
    KAFKA_TOPICS.MARKET_UPDATED,
  ]);

  await consumer.run({
    eachMessage: async ({ topic, message }) => {
      const data = parseMessage(message);
      if (!data) return;

      try {
        if (topic === KAFKA_TOPICS.TRADE_EXECUTED) {
          await handleTradeExecuted(data);
        } else if (topic === KAFKA_TOPICS.ORDERS_CANCELLED) {
          await handleOrderCancelled(data);
        } else if (topic === KAFKA_TOPICS.MARKET_UPDATED) {
          await handleMarketUpdated(data);
        }
      } catch (err) {
        console.error('[Notification] Error:', err.message);
      }
    },
  });

  console.log('[Notification] Kafka consumers started');
};

const handleTradeExecuted = async (trade) => {
  broadcast('trade', trade);
  broadcast('market:update', { symbol: trade.symbol, price: trade.price, quantity: trade.quantity });

  if (trade.buyOrder?.userId) {
    await sendNotification(
      trade.buyOrder.userId,
      NOTIFICATION_TYPES.TRADE_EXECUTED,
      `Buy order filled: ${trade.quantity} x ${trade.symbol} @ ₹${trade.price}`,
      { trade, side: 'BUY' }
    );
  }

  if (trade.sellOrder?.userId) {
    await sendNotification(
      trade.sellOrder.userId,
      NOTIFICATION_TYPES.TRADE_EXECUTED,
      `Sell order filled: ${trade.quantity} x ${trade.symbol} @ ₹${trade.price}`,
      { trade, side: 'SELL' }
    );
  }

  try {
    const { data } = await axios.get(`${MATCHING_URL}/api/orderbook/${trade.symbol}`);
    broadcast('orderbook:update', data.data);
  } catch {
    // order book fetch optional
  }
};

const handleOrderCancelled = async (data) => {
  await sendNotification(
    data.userId,
    NOTIFICATION_TYPES.ORDER_CANCELLED,
    `Order cancelled: ${data.type} ${data.remainingQuantity} x ${data.symbol}`,
    { order: data }
  );
  emitToUser(data.userId, 'order:cancelled', data);
};

const handleMarketUpdated = async (market) => {
  broadcast('market:price', market);

  try {
    const { data: alertsData } = await axios.get(`${AUTH_URL}/api/auth/internal/users/all/alerts`).catch(() => null);
    // Price alerts handled per-user via stored alerts - simplified inline check
    await checkAlertsForSymbol(market.symbol, market.currentPrice);
  } catch {
    await checkAlertsForSymbol(market.symbol, market.currentPrice);
  }
};

const userAlertsCache = new Map();

export const registerUserAlerts = (userId, alerts) => {
  userAlertsCache.set(userId, alerts);
};

const checkAlertsForSymbol = async (symbol, currentPrice) => {
  for (const [userId, alerts] of userAlertsCache) {
    for (const alert of alerts) {
      if (alert.triggered || alert.stock !== symbol) continue;

      const triggered =
        (alert.condition === 'ABOVE' && currentPrice > alert.targetPrice) ||
        (alert.condition === 'BELOW' && currentPrice < alert.targetPrice);

      if (triggered) {
        alert.triggered = true;
        await sendNotification(
          userId,
          NOTIFICATION_TYPES.PRICE_ALERT,
          `Price alert: ${symbol} is now ₹${currentPrice} (${alert.condition} ₹${alert.targetPrice})`,
          { symbol, currentPrice, alert }
        );
      }
    }
  }
};

export { broadcast, emitToUser };
