import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/db.js';
import { connectRedis } from './config/redis.js';
import marketDataRoutes from './routes/marketDataRoutes.js';
import { startTradeConsumer } from './kafka/consumer.js';
import * as marketDataService from './services/marketDataService.js';

const app = express();
const PORT = process.env.MARKET_DATA_SERVICE_PORT || 3005;

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'market-data-service', timestamp: new Date().toISOString() });
});

app.use('/api/market', marketDataRoutes);

const start = async () => {
  await connectDB();
  await connectRedis();
  await marketDataService.initKafka();
  await marketDataService.seedMarketData();
  await startTradeConsumer();
  app.listen(PORT, () => console.log(`[Market Data Service] Running on port ${PORT}`));
};

start().catch((err) => {
  console.error('[Market Data Service] Failed to start:', err);
  process.exit(1);
});
