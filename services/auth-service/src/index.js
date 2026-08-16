import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { connectDB } from './config/db.js';
import { connectRedis } from './config/redis.js';
import authRoutes from './routes/authRoutes.js';
import { errorHandler, notFoundHandler, requestLogger } from './middlewares/errorHandler.js';

const app = express();
const PORT = process.env.AUTH_SERVICE_PORT || 3001;

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());
app.use(cookieParser());
app.use(requestLogger);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'auth-service', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const start = async () => {
  await connectDB();
  await connectRedis();
  app.listen(PORT, () => console.log(`[Auth Service] Running on port ${PORT}`));
};

start().catch((err) => {
  console.error('[Auth Service] Failed to start:', err);
  process.exit(1);
});
