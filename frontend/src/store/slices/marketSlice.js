import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
//import api from '../services/api';
import api from '../../services/api';

export const fetchMarketData = createAsyncThunk('market/fetchAll', async () => {
  const { data } = await api.get('/market');
  return data.data.stocks;
});

export const fetchStockTrades = createAsyncThunk('market/fetchTrades', async (symbol) => {
  const { data } = await api.get(`/market/${symbol}/trades`);
  return { symbol, trades: data.data.trades };
});

const marketSlice = createSlice({
  name: 'market',
  initialState: {
    stocks: [],
    selectedSymbol: 'TCS',
    recentTrades: {},
    livePrices: {},
    loading: false,
  },
  reducers: {
    setSelectedSymbol: (state, action) => { state.selectedSymbol = action.payload; },
    updateLivePrice: (state, action) => {
      const { symbol, currentPrice, volume, high, low, change, changePercent } = action.payload;
      state.livePrices[symbol] = action.payload;
      const idx = state.stocks.findIndex((s) => s.symbol === symbol);
      if (idx !== -1) {
        state.stocks[idx] = { ...state.stocks[idx], currentPrice, volume, high, low, change, changePercent };
      }
    },
    addRecentTrade: (state, action) => {
      const trade = action.payload;
      const sym = trade.symbol;
      if (!state.recentTrades[sym]) state.recentTrades[sym] = [];
      state.recentTrades[sym].unshift(trade);
      state.recentTrades[sym] = state.recentTrades[sym].slice(0, 50);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMarketData.pending, (state) => { state.loading = true; })
      .addCase(fetchMarketData.fulfilled, (state, action) => {
        state.loading = false;
        state.stocks = action.payload;
        action.payload.forEach((s) => { state.livePrices[s.symbol] = s; });
      })
      .addCase(fetchStockTrades.fulfilled, (state, action) => {
        state.recentTrades[action.payload.symbol] = action.payload.trades;
      });
  },
});

export const { setSelectedSymbol, updateLivePrice, addRecentTrade } = marketSlice.actions;
export default marketSlice.reducer;
