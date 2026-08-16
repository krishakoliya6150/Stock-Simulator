import { asyncHandler } from '@stock-sim/shared';
import * as orderService from '../services/orderService.js';

export const placeOrder = asyncHandler(async (req, res) => {
  const order = await orderService.placeOrder(req.userId, req.body);
  res.status(201).json({ success: true, data: { order } });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await orderService.cancelOrder(req.userId, req.params.orderId);
  res.json({ success: true, data: { order } });
});

export const getOrders = asyncHandler(async (req, res) => {
  const result = await orderService.getUserOrders(req.userId, {
    status: req.query.status,
    page: parseInt(req.query.page) || 1,
    limit: parseInt(req.query.limit) || 20,
  });
  res.json({ success: true, data: result });
});

export const getActiveOrders = asyncHandler(async (req, res) => {
  const orders = await orderService.getActiveOrders(req.userId);
  res.json({ success: true, data: { orders } });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(req.params.orderId);
  if (!order) return res.status(404).json({ success: false, error: { message: 'Order not found' } });
  res.json({ success: true, data: { order } });
});

export const processTrade = asyncHandler(async (req, res) => {
  await orderService.processTrade(req.body);
  res.json({ success: true, data: { processed: true } });
});
