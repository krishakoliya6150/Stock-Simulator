import axios from 'axios';
import {
  AppError,
  generateOrderId,
  createProducer,
  publishEvent,
  isStubProducer,
  KAFKA_TOPICS,
  ORDER_STATUS,
  ORDER_TYPES,
  STOCKS,
} from '@stock-sim/shared';
import { Order } from '../models/Order.js';
import { cacheActiveOrders, getCachedActiveOrders, invalidateOrderCache } from '../config/redis.js';

const PORTFOLIO_URL = process.env.PORTFOLIO_SERVICE_URL || 'http://localhost:3002';
const MATCHING_ENGINE_URL = process.env.MATCHING_ENGINE_URL || 'http://localhost:3004';

let producer = null;

export const initKafka = async () => {
  producer = await createProducer('order-service');
  if (isStubProducer(producer)) {
    console.warn('[Order] Kafka producer unavailable, will use HTTP fallback to matching engine');
  } else {
    console.log('[Order] Kafka producer connected');
  }
};

const validateStock = (symbol) => {
  const stock = STOCKS.find((s) => s.symbol === symbol.toUpperCase());
  if (!stock) throw new AppError(`Invalid stock symbol: ${symbol}`, 400, 'INVALID_SYMBOL');
  return stock;
};

const validateWithPortfolio = async (userId, type, symbol, quantity, price) => {
  try {
    if (type === ORDER_TYPES.BUY) {
      await axios.post(`${PORTFOLIO_URL}/api/portfolio/validate/buy`, { userId, quantity, price });
    } else {
      await axios.post(`${PORTFOLIO_URL}/api/portfolio/validate/sell`, { userId, symbol, quantity });
    }
  } catch (err) {
    const message = err.response?.data?.error?.message || 'Portfolio validation failed';
    const code = err.response?.data?.error?.code || 'VALIDATION_FAILED';
    throw new AppError(message, err.response?.status || 400, code);
  }
};

const publishOrderCreated = async (event) => {
  try {
    if (producer && !isStubProducer(producer)) {
      await publishEvent(producer, KAFKA_TOPICS.ORDERS_CREATED, event.orderId, event);
      return;
    }
    throw new Error('KAFKA_UNAVAILABLE');
  } catch (err) {
    console.warn('[Order] Kafka publish failed, using HTTP fallback:', err.message);
    await axios.post(`${MATCHING_ENGINE_URL}/api/match`, event);
  }
};

const publishOrderCancelled = async (event) => {
  try {
    if (producer && !isStubProducer(producer)) {
      await publishEvent(producer, KAFKA_TOPICS.ORDERS_CANCELLED, event.orderId, event);
      return;
    }
    throw new Error('KAFKA_UNAVAILABLE');
  } catch (err) {
    console.warn('[Order] Kafka cancel publish failed, using HTTP fallback:', err.message);
    await axios.post(`${MATCHING_ENGINE_URL}/api/match/cancel`, event);
  }
};

// export const placeOrder = async (userId, { stock, type, quantity, price }) => {
//   validateStock(stock);
//   const symbol = stock.toUpperCase();
//   const orderType = type.toUpperCase();

//   if (!Object.values(ORDER_TYPES).includes(orderType)) {
//     throw new AppError('Invalid order type. Use BUY or SELL', 400, 'INVALID_TYPE');
//   }
//   if (!quantity || quantity < 1) throw new AppError('Quantity must be at least 1', 400, 'INVALID_QUANTITY');
//   if (!price || price <= 0) throw new AppError('Price must be positive', 400, 'INVALID_PRICE');

//   await validateWithPortfolio(userId, orderType, symbol, quantity, price);

//   const orderId = generateOrderId();
//   const order = await Order.create({
//     orderId,
//     userId,
//     symbol,
//     type: orderType,
//     quantity,
//     price,
//     status: ORDER_STATUS.PENDING,
//   });

//   const event = {
//     orderId: order.orderId,
//     userId: order.userId.toString(),
//     symbol: order.symbol,
//     type: order.type,
//     quantity: order.quantity,
//     price: order.price,
//     timestamp: new Date().toISOString(),
//   };

//   await publishOrderCreated(event);
//   await invalidateOrderCache(userId);

//   return order;
// };
export const placeOrder = async (userId, { stock, type, quantity, price }) => {
  console.log("=== START placeOrder ===");

  validateStock(stock);
  console.log("✓ validateStock completed");

  const symbol = stock.toUpperCase();
  const orderType = type.toUpperCase();

  if (!Object.values(ORDER_TYPES).includes(orderType)) {
    throw new AppError('Invalid order type. Use BUY or SELL', 400, 'INVALID_TYPE');
  }

  if (!quantity || quantity < 1)
    throw new AppError('Quantity must be at least 1', 400, 'INVALID_QUANTITY');

  if (!price || price <= 0)
    throw new AppError('Price must be positive', 400, 'INVALID_PRICE');

  console.log("✓ Input validation completed");

  await validateWithPortfolio(userId, orderType, symbol, quantity, price);
  console.log("✓ validateWithPortfolio completed");

  const orderId = generateOrderId();

  const order = await Order.create({
    orderId,
    userId,
    symbol,
    type: orderType,
    quantity,
    price,
    status: ORDER_STATUS.PENDING,
  });

  console.log("✓ Order.create completed");

  const event = {
    orderId: order.orderId,
    userId: order.userId.toString(),
    symbol: order.symbol,
    type: order.type,
    quantity: order.quantity,
    price: order.price,
    timestamp: new Date().toISOString(),
  };

  console.log("Publishing order...");

  await publishOrderCreated(event);

  console.log("✓ publishOrderCreated completed");

  await invalidateOrderCache(userId);

  console.log("✓ invalidateOrderCache completed");

  console.log("=== RETURNING ORDER ===");

  return order;
};

export const cancelOrder = async (userId, orderId) => {
  const order = await Order.findOne({ orderId, userId });
  if (!order) throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');

  if ([ORDER_STATUS.FILLED, ORDER_STATUS.CANCELLED].includes(order.status)) {
    throw new AppError(`Cannot cancel order with status ${order.status}`, 400, 'INVALID_STATUS');
  }

  order.status = ORDER_STATUS.CANCELLED;
  await order.save();
  await invalidateOrderCache(userId);

  const event = {
    orderId: order.orderId,
    userId: order.userId.toString(),
    symbol: order.symbol,
    type: order.type,
    remainingQuantity: order.quantity - order.filledQuantity,
    timestamp: new Date().toISOString(),
  };

  await publishOrderCancelled(event);
  return order;
};

export const getUserOrders = async (userId, { status, page = 1, limit = 20 } = {}) => {
  const query = { userId };
  if (status) query.status = status.toUpperCase();

  const skip = (page - 1) * limit;
  const [orders, total] = await Promise.all([
    Order.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(query),
  ]);

  return { orders, pagination: { page, limit, total, pages: Math.ceil(total / limit) } };
};

export const getActiveOrders = async (userId) => {
  const cached = await getCachedActiveOrders(userId);
  if (cached) return cached;

  const orders = await Order.find({
    userId,
    status: { $in: [ORDER_STATUS.PENDING, ORDER_STATUS.PARTIALLY_FILLED] },
  }).sort({ createdAt: -1 });

  await cacheActiveOrders(userId, orders);
  return orders;
};

export const updateOrderFromTrade = async (orderId, filledQty, fillPrice) => {
  const order = await Order.findOne({ orderId });
  if (!order) return null;

  const newFilled = order.filledQuantity + filledQty;
  const prevTotal = order.averageFillPrice * order.filledQuantity;
  order.averageFillPrice = (prevTotal + fillPrice * filledQty) / newFilled;
  order.filledQuantity = newFilled;

  if (newFilled >= order.quantity) {
    order.status = ORDER_STATUS.FILLED;
  } else {
    order.status = ORDER_STATUS.PARTIALLY_FILLED;
  }

  await order.save();
  await invalidateOrderCache(order.userId.toString());
  return order;
};

export const processTrade = async (trade) => {
  if (trade.buyOrder?.orderId) {
    await updateOrderFromTrade(trade.buyOrder.orderId, trade.quantity, trade.price);
  }
  if (trade.sellOrder?.orderId) {
    await updateOrderFromTrade(trade.sellOrder.orderId, trade.quantity, trade.price);
  }
};

export const getOrderById = async (orderId) => Order.findOne({ orderId });

export const getProducer = () => producer;
