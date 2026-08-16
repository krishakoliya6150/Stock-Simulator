export const KAFKA_TOPICS = {
  ORDERS_CREATED: 'orders-created',
  ORDERS_CANCELLED: 'orders-cancelled',
  TRADE_EXECUTED: 'trade-executed',
  MARKET_UPDATED: 'market-updated',
  NOTIFICATIONS: 'notifications',
};

export const ORDER_TYPES = {
  BUY: 'BUY',
  SELL: 'SELL',
};

export const ORDER_STATUS = {
  PENDING: 'PENDING',
  PARTIALLY_FILLED: 'PARTIALLY_FILLED',
  FILLED: 'FILLED',
  CANCELLED: 'CANCELLED',
};

export const NOTIFICATION_TYPES = {
  TRADE_EXECUTED: 'TRADE_EXECUTED',
  ORDER_PARTIAL: 'ORDER_PARTIAL',
  ORDER_CANCELLED: 'ORDER_CANCELLED',
  PRICE_ALERT: 'PRICE_ALERT',
};

export const INITIAL_CASH = 1_000_000;

// Each new user gets these starter holdings so they can sell immediately
export const INITIAL_HOLDINGS = [
  { symbol: 'TCS',        quantity: 10, avgPrice: 3500 },
  { symbol: 'RELIANCE',   quantity: 10, avgPrice: 2450 },
  { symbol: 'INFY',       quantity: 10, avgPrice: 1450 },
  { symbol: 'HDFCBANK',   quantity: 10, avgPrice: 1650 },
  { symbol: 'ICICIBANK',  quantity: 10, avgPrice: 980  },
  { symbol: 'SBIN',       quantity: 10, avgPrice: 620  },
  { symbol: 'WIPRO',      quantity: 10, avgPrice: 420  },
  { symbol: 'ITC',        quantity: 10, avgPrice: 450  },
  { symbol: 'BHARTIARTL', quantity: 10, avgPrice: 1180 },
  { symbol: 'LT',         quantity: 10, avgPrice: 3200 },
];

export const STOCKS = [
  { symbol: 'TCS', name: 'Tata Consultancy Services', basePrice: 3500 },
  { symbol: 'RELIANCE', name: 'Reliance Industries', basePrice: 2450 },
  { symbol: 'INFY', name: 'Infosys Limited', basePrice: 1450 },
  { symbol: 'HDFCBANK', name: 'HDFC Bank', basePrice: 1650 },
  { symbol: 'ICICIBANK', name: 'ICICI Bank', basePrice: 980 },
  { symbol: 'SBIN', name: 'State Bank of India', basePrice: 620 },
  { symbol: 'WIPRO', name: 'Wipro Limited', basePrice: 420 },
  { symbol: 'ITC', name: 'ITC Limited', basePrice: 450 },
  { symbol: 'BHARTIARTL', name: 'Bharti Airtel', basePrice: 1180 },
  { symbol: 'LT', name: 'Larsen & Toubro', basePrice: 3200 },
];

export const SERVICE_PORTS = {
  API_GATEWAY: 3000,
  AUTH: 3001,
  PORTFOLIO: 3002,
  ORDER: 3003,
  MATCHING_ENGINE: 3004,
  MARKET_DATA: 3005,
  NOTIFICATION: 3006,
};
