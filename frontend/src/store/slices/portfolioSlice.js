import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
//import api from '../services/api';
import api from '../../services/api';

export const fetchPortfolio = createAsyncThunk('portfolio/fetch', async () => {
  const { data } = await api.get('/portfolio');
  return data.data;
});

export const fetchTradeHistory = createAsyncThunk('portfolio/trades', async () => {
  const { data } = await api.get('/portfolio/trades');
  return data.data.trades;
});

export const placeOrder = createAsyncThunk('portfolio/placeOrder', async (order, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/orders', order);
    return data.data.order;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error?.message || 'Order failed');
  }
});

export const cancelOrder = createAsyncThunk('portfolio/cancelOrder', async (orderId, { rejectWithValue }) => {
  try {
    const { data } = await api.delete(`/orders/${orderId}`);
    return data.data.order;
  } catch (err) {
    return rejectWithValue(err.response?.data?.error?.message || 'Cancel failed');
  }
});

export const fetchOrders = createAsyncThunk('portfolio/fetchOrders', async (status) => {
  const { data } = await api.get('/orders', { params: status ? { status } : {} });
  return data.data.orders;
});

export const fetchActiveOrders = createAsyncThunk('portfolio/fetchActiveOrders', async () => {
  const { data } = await api.get('/orders/active');
  return data.data.orders;
});

const portfolioSlice = createSlice({
  name: 'portfolio',
  initialState: {
    data: null,
    orders: [],
    activeOrders: [],
    tradeHistory: [],
    loading: false,
    orderError: null,
  },
  reducers: {
    clearOrderError: (state) => { state.orderError = null; },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchPortfolio.fulfilled, (state, action) => { state.data = action.payload; })
      .addCase(fetchTradeHistory.fulfilled, (state, action) => { state.tradeHistory = action.payload; })
      .addCase(fetchOrders.fulfilled, (state, action) => { state.orders = action.payload; })
      .addCase(fetchActiveOrders.fulfilled, (state, action) => { state.activeOrders = action.payload; })
      .addCase(placeOrder.pending, (state) => { state.loading = true; state.orderError = null; })
      .addCase(placeOrder.fulfilled, (state) => { state.loading = false; })
      .addCase(placeOrder.rejected, (state, action) => { state.loading = false; state.orderError = action.payload; })
      .addCase(cancelOrder.fulfilled, (state, action) => {
        state.activeOrders = state.activeOrders.filter((o) => o.orderId !== action.payload.orderId);
      });
  },
});

export const { clearOrderError } = portfolioSlice.actions;
export default portfolioSlice.reducer;
