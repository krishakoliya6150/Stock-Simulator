export const setupSockets = (io) => {
  io.on('connection', (socket) => {
    console.log(`[Socket] Client connected: ${socket.id}`);

    socket.on('authenticate', (userId) => {
      if (userId) {
        socket.join(`user:${userId}`);
        socket.userId = userId;
        console.log(`[Socket] User ${userId} joined room`);
      }
    });

    socket.on('subscribe:market', (symbol) => {
      socket.join(`market:${symbol.toUpperCase()}`);
    });

    socket.on('subscribe:orderbook', (symbol) => {
      socket.join(`orderbook:${symbol.toUpperCase()}`);
    });

    socket.on('register:alerts', ({ userId, alerts }) => {
      import('../kafka/consumer.js').then(({ registerUserAlerts }) => {
        registerUserAlerts(userId, alerts || []);
      });
    });

    socket.on('disconnect', () => {
      console.log(`[Socket] Client disconnected: ${socket.id}`);
    });
  });
};
