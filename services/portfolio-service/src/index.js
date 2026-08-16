import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import { createHealthHandler, getMongooseStatus } from '@stock-sim/shared';
import { connectDB } from './config/db.js';
import { connectRedis, isRedisAvailable, getRedis } from './config/redis.js';
import portfolioRoutes from './routes/portfolioRoutes.js';
import { startTradeConsumer } from './kafka/consumer.js';
import { errorHandler, requestLogger } from './middlewares/errorHandler.js';
import { seedAllEmptyPortfolios } from './services/portfolioService.js';

const app = express();
const PORT = process.env.PORTFOLIO_SERVICE_PORT || 3002;
const startTime = Date.now();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());
app.use(requestLogger);

app.get(
  '/health',
  createHealthHandler({
    service: 'portfolio-service',
    getMongoStatus: () => getMongooseStatus(mongoose),
    isRedisAvailable,
    getRedisClient: getRedis,
    startTime,
  })
);

app.use('/api/portfolio', portfolioRoutes);

app.use(errorHandler);

const start = async () => {
  await connectDB();
  await connectRedis();
  await startTradeConsumer();
  // Patch any existing users who registered before starter holdings were added
  await seedAllEmptyPortfolios();
  app.listen(PORT, () => console.log(`[Portfolio Service] Running on port ${PORT}`));
};

start().catch((err) => {
  console.error('[Portfolio Service] Failed to start:', err);
  process.exit(1);
});
