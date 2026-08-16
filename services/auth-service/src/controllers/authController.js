import { asyncHandler } from '@stock-sim/shared';
import * as authService from '../services/authService.js';

const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ success: false, error: { message: 'Name, email, and password required' } });
  }

  const { user, token } = await authService.registerUser({ name, email, password });
  res.cookie(authService.COOKIE_NAME, token, cookieOptions);
  res.status(201).json({ success: true, data: { user } });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const { user, token } = await authService.loginUser({ email, password });
  res.cookie(authService.COOKIE_NAME, token, cookieOptions);
  res.json({ success: true, data: { user } });
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutUser(req.userId);
  res.clearCookie(authService.COOKIE_NAME);
  res.json({ success: true, message: 'Logged out successfully' });
});

export const getProfile = asyncHandler(async (req, res) => {
  const user = await authService.getUserProfile(req.userId);
  res.json({ success: true, data: { user } });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateUserProfile(req.userId, req.body);
  res.json({ success: true, data: { user } });
});

export const getWatchlist = asyncHandler(async (req, res) => {
  const user = await authService.getUserProfile(req.userId);
  res.json({ success: true, data: { watchlist: user.watchlist } });
});

export const addWatchlist = asyncHandler(async (req, res) => {
  const watchlist = await authService.addToWatchlist(req.userId, req.body.symbol);
  res.json({ success: true, data: { watchlist } });
});

export const removeWatchlist = asyncHandler(async (req, res) => {
  const watchlist = await authService.removeFromWatchlist(req.userId, req.params.symbol);
  res.json({ success: true, data: { watchlist } });
});

export const createPriceAlert = asyncHandler(async (req, res) => {
  const alerts = await authService.addPriceAlert(req.userId, req.body);
  res.status(201).json({ success: true, data: { priceAlerts: alerts } });
});

export const deletePriceAlert = asyncHandler(async (req, res) => {
  const alerts = await authService.removePriceAlert(req.userId, req.params.alertId);
  res.json({ success: true, data: { priceAlerts: alerts } });
});

export const verifyAuth = asyncHandler(async (req, res) => {
  const user = await authService.getUserProfile(req.userId);
  res.json({ success: true, data: { userId: req.userId, user } });
});

export const getAlerts = asyncHandler(async (req, res) => {
  const user = await authService.getUserProfile(req.userId);
  res.json({ success: true, data: { priceAlerts: user.priceAlerts } });
});

export const getUserAlerts = asyncHandler(async (req, res) => {
  const user = await authService.getUserById(req.params.userId);
  res.json({ success: true, data: { priceAlerts: user.priceAlerts, watchlist: user.watchlist } });
});
