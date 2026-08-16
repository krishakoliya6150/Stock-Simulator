import 'dotenv/config';
import express from 'express';
import { createHealthHandler } from '@stock-sim/shared';
import { connectRedis, isRedisAvailable, getRedis } from './config/redis.js';
import { startMatchingEngine } from './kafka/consumer.js';
import orderBookRoutes from './routes/orderBookRoutes.js';
import matchRoutes from './routes/matchRoutes.js';

const app = express();
const PORT = process.env.MATCHING_ENGINE_PORT || 3004;
const startTime = Date.now();

app.use(express.json());

app.get(
  '/health',
  createHealthHandler({
    service: 'matching-engine',
    isRedisAvailable,
    getRedisClient: getRedis,
    startTime,
  })
);

app.use('/api/orderbook', orderBookRoutes);
app.use('/api/match', matchRoutes);

const start = async () => {
  await connectRedis();
  await startMatchingEngine();
  app.listen(PORT, () => console.log(`[Matching Engine] Running on port ${PORT}`));
};

start().catch((err) => {
  console.error('[Matching Engine] Failed to start:', err);
  process.exit(1);
});
