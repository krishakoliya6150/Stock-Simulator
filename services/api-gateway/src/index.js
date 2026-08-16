import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectRedis, createRateLimiter } from './config/redis.js';
import { requestLogger, errorHandler } from './middlewares/auth.js';
import gatewayRoutes from './routes/gatewayRoutes.js';

const app = express();
const PORT = process.env.API_GATEWAY_PORT || 3000;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(requestLogger);
app.use(createRateLimiter());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'api-gateway', timestamp: new Date().toISOString() });
});

app.use('/api', gatewayRoutes);

app.use(errorHandler);

const start = async () => {
  await connectRedis();
  app.listen(PORT, () => console.log(`[API Gateway] Running on port ${PORT}`));
};

start().catch((err) => {
  console.error('[API Gateway] Failed to start:', err);
  process.exit(1);
});