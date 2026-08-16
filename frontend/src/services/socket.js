import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3006';

let socket = null;

export const connectSocket = (userId) => {
  if (socket?.connected) return socket;

  socket = io(SOCKET_URL, { transports: ['websocket', 'polling'], withCredentials: true });

  socket.on('connect', () => {
    if (userId) socket.emit('authenticate', userId);
  });

  return socket;
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;

export const subscribeMarket = (symbol) => {
  socket?.emit('subscribe:market', symbol);
};

export const subscribeOrderBook = (symbol) => {
  socket?.emit('subscribe:orderbook', symbol);
};

export const registerAlerts = (userId, alerts) => {
  socket?.emit('register:alerts', { userId, alerts });
};
