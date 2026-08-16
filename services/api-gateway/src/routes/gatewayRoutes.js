import { Router } from 'express';
import axios from 'axios';
import { asyncHandler } from '@stock-sim/shared';
import { authenticate, initPortfolioOnRegister } from '../middlewares/auth.js';

const AUTH_URL = process.env.AUTH_SERVICE_URL || 'http://localhost:3001';
const PORTFOLIO_URL = process.env.PORTFOLIO_SERVICE_URL || 'http://localhost:3002';
const MATCHING_URL = process.env.MATCHING_ENGINE_URL || 'http://localhost:3004';
const ORDER_URL = process.env.ORDER_SERVICE_URL || 'http://localhost:3003';
const MARKET_URL = process.env.MARKET_DATA_SERVICE_URL || 'http://localhost:3005';

const router = Router();

const withAuth = (req) => ({
  headers: { cookie: req.headers.cookie, 'x-user-id': req.userId },
  withCredentials: true,
});

// forward axios 4xx errors with the correct status code
const forward = async (fn, res) => {
  try {
    await fn();
  } catch (err) {
    const status = err.response?.status || 500;
    const body = err.response?.data || { success: false, error: { message: err.message } };
    res.status(status).json(body);
  }
};

// ─── Auth ─────────────────────────────────────────────────────────────────────

router.post('/auth/register', asyncHandler(async (req, res) => {
  const response = await axios.post(`${AUTH_URL}/api/auth/register`, req.body);
  const setCookie = response.headers['set-cookie'];
  if (setCookie) res.setHeader('set-cookie', setCookie);
  if (response.data.data?.user?.id) {
    await initPortfolioOnRegister(response.data.data.user.id);
  }
  res.status(201).json(response.data);
}));

router.post('/auth/login', asyncHandler(async (req, res) => {
  const response = await axios.post(`${AUTH_URL}/api/auth/login`, req.body);
  const setCookie = response.headers['set-cookie'];
  if (setCookie) res.setHeader('set-cookie', setCookie);
  res.json(response.data);
}));

router.post('/auth/logout', authenticate, asyncHandler(async (req, res) => {
  const response = await axios.post(`${AUTH_URL}/api/auth/logout`, {}, withAuth(req));
  res.clearCookie(process.env.COOKIE_NAME || 'stock_sim_token');
  res.json(response.data);
}));

router.get('/auth/profile', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${AUTH_URL}/api/auth/profile`, withAuth(req));
  res.json(data);
}));

router.put('/auth/profile', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.put(`${AUTH_URL}/api/auth/profile`, req.body, withAuth(req));
  res.json(data);
}));

router.get('/auth/verify', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${AUTH_URL}/api/auth/verify`, withAuth(req));
  res.json(data);
}));

router.get('/auth/watchlist', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${AUTH_URL}/api/auth/watchlist`, withAuth(req));
  res.json(data);
}));

router.post('/auth/watchlist', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.post(`${AUTH_URL}/api/auth/watchlist`, req.body, withAuth(req));
  res.json(data);
}));

router.delete('/auth/watchlist/:symbol', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.delete(`${AUTH_URL}/api/auth/watchlist/${req.params.symbol}`, withAuth(req));
  res.json(data);
}));

router.get('/auth/alerts', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${AUTH_URL}/api/auth/alerts`, withAuth(req));
  res.json(data);
}));

router.post('/auth/alerts', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.post(`${AUTH_URL}/api/auth/alerts`, req.body, withAuth(req));
  res.json(data);
}));

router.delete('/auth/alerts/:alertId', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.delete(`${AUTH_URL}/api/auth/alerts/${req.params.alertId}`, withAuth(req));
  res.json(data);
}));

// ─── Portfolio ────────────────────────────────────────────────────────────────

router.get('/portfolio', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${PORTFOLIO_URL}/api/portfolio/${req.userId}`, { params: req.query });
  res.json(data);
}));

router.get('/portfolio/trades', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${PORTFOLIO_URL}/api/portfolio/${req.userId}/trades`, { params: req.query });
  res.json(data);
}));

// ─── Orders ───────────────────────────────────────────────────────────────────

router.post('/orders', authenticate, asyncHandler(async (req, res) => {
  await forward(async () => {
    const { data } = await axios.post(`${ORDER_URL}/api/orders`, req.body, withAuth(req));
    res.status(201).json(data);
  }, res);
}));

// /orders/active MUST be before /orders/:orderId to avoid route shadowing
router.get('/orders/active', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${ORDER_URL}/api/orders/active`, withAuth(req));
  res.json(data);
}));

router.get('/orders', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${ORDER_URL}/api/orders`, { ...withAuth(req), params: req.query });
  res.json(data);
}));

router.get('/orders/:orderId', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${ORDER_URL}/api/orders/${req.params.orderId}`, withAuth(req));
  res.json(data);
}));

router.delete('/orders/:orderId', authenticate, asyncHandler(async (req, res) => {
  const { data } = await axios.delete(`${ORDER_URL}/api/orders/${req.params.orderId}`, withAuth(req));
  res.json(data);
}));

// ─── Market Data ──────────────────────────────────────────────────────────────

// specific routes before param routes
router.get('/market/stats', asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${MARKET_URL}/api/market/stats`);
  res.json(data);
}));

router.get('/market/:symbol/trades', asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${MARKET_URL}/api/market/${req.params.symbol}/trades`, { params: req.query });
  res.json(data);
}));

router.get('/market/:symbol', asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${MARKET_URL}/api/market/${req.params.symbol}`);
  res.json(data);
}));

router.get('/market', asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${MARKET_URL}/api/market`);
  res.json(data);
}));

// ─── Order Book ───────────────────────────────────────────────────────────────

router.get('/orderbook/:symbol', asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${MATCHING_URL}/api/orderbook/${req.params.symbol}`, { params: req.query });
  res.json(data);
}));

router.get('/orderbook', asyncHandler(async (req, res) => {
  const { data } = await axios.get(`${MATCHING_URL}/api/orderbook`);
  res.json(data);
}));

export default router;