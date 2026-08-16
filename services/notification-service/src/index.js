import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { initKafka, startConsumers, setSocketIO, broadcast, emitToUser } from './kafka/consumer.js';
import { setupSockets } from './sockets/index.js';

const app = express();
const server = createServer(app);
const PORT = process.env.NOTIFICATION_SERVICE_PORT || 3006;

const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  },
});

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json());

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'notification-service', timestamp: new Date().toISOString() });
});

// HTTP fallback: called by matching engine when Kafka is unavailable
app.post('/api/notify/trade', (req, res) => {
  const trade = req.body;
  broadcast('trade', trade);
  broadcast('market:update', { symbol: trade.symbol, price: trade.price, quantity: trade.quantity });

  if (trade.buyOrder?.userId) {
    const notif = {
      id: `NOTIF-${Date.now()}-buy`,
      type: 'TRADE_EXECUTED',
      message: `Buy order filled: ${trade.quantity} x ${trade.symbol} @ ₹${trade.price}`,
      metadata: { trade, side: 'BUY' },
      timestamp: new Date().toISOString(),
    };
    emitToUser(trade.buyOrder.userId, 'notification', notif);
  }
  if (trade.sellOrder?.userId) {
    const notif = {
      id: `NOTIF-${Date.now()}-sell`,
      type: 'TRADE_EXECUTED',
      message: `Sell order filled: ${trade.quantity} x ${trade.symbol} @ ₹${trade.price}`,
      metadata: { trade, side: 'SELL' },
      timestamp: new Date().toISOString(),
    };
    emitToUser(trade.sellOrder.userId, 'notification', notif);
  }

  res.json({ success: true });
});

// HTTP fallback: broadcast orderbook update
app.post('/api/notify/orderbook', (req, res) => {
  broadcast('orderbook:update', req.body);
  res.json({ success: true });
});

setSocketIO(io);
setupSockets(io);

const start = async () => {
  await initKafka();
  try {
    await startConsumers();
  } catch (err) {
    console.warn('[Notification Service] Kafka consumers failed, using HTTP fallback only:', err.message);
  }
  server.listen(PORT, () => console.log(`[Notification Service] Running on port ${PORT} with WebSocket`));
};

start().catch((err) => {
  console.error('[Notification Service] Failed to start:', err);
  process.exit(1);
});

export { io };
