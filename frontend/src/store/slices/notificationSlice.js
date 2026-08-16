import { createSlice } from '@reduxjs/toolkit';

const notificationSlice = createSlice({
  name: 'notifications',
  initialState: { items: [], orderBook: null },
  reducers: {
    addNotification: (state, action) => {
      state.items.unshift(action.payload);
      state.items = state.items.slice(0, 100);
    },
    clearNotifications: (state) => { state.items = []; },
    updateOrderBook: (state, action) => { state.orderBook = action.payload; },
  },
});

export const { addNotification, clearNotifications, updateOrderBook } = notificationSlice.actions;
export default notificationSlice.reducer;
