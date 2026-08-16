import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { createHealthHandler, getMongooseStatus } from '@stock-sim/shared';
import { connectDB } from './config/db.js';
import { connectRedis, isRedisAvailable, getRedis } from './config/redis.js';
import orderRoutes from './routes/orderRoutes.js';
import { startTradeConsumer } from './kafka/consumer.js';
import { extractUserId, errorHandler, requestLogger } from './middlewares/authMiddleware.js';
import * as orderService from './services/orderService.js';

const app = express();
const PORT = process.env.ORDER_SERVICE_PORT || 3003;
const startTime = Date.now();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(requestLogger);

app.get(
  '/health',
  createHealthHandler({
    service: 'order-service',
    getMongoStatus: () => getMongooseStatus(mongoose),
    isRedisAvailable,
    getRedisClient: getRedis,
    startTime,
  })
);

app.use('/api/orders', extractUserId, orderRoutes);

app.use(errorHandler);

const start = async () => {
  await connectDB();
  await connectRedis();
  await orderService.initKafka();
  await startTradeConsumer();
  app.listen(PORT, () => console.log(`[Order Service] Running on port ${PORT}`));
};

start().catch((err) => {
  console.error('[Order Service] Failed to start:', err);
  process.exit(1);
});
