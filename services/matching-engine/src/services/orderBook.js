import { ORDER_TYPES } from '@stock-sim/shared';

/**
 * Price-Time Priority Order Book
 * Buy orders: highest price first, then earliest timestamp
 * Sell orders: lowest price first, then earliest timestamp
 */
export class OrderBook {
  constructor(symbol) {
    this.symbol = symbol;
    this.buyOrders = [];
    this.sellOrders = [];
    this.orderMap = new Map();
  }

  addOrder(order) {
    this.orderMap.set(order.orderId, order);

    if (order.type === ORDER_TYPES.BUY) {
      this.buyOrders.push(order);
      this.buyOrders.sort((a, b) => b.price - a.price || new Date(a.timestamp) - new Date(b.timestamp));
    } else {
      this.sellOrders.push(order);
      this.sellOrders.sort((a, b) => a.price - b.price || new Date(a.timestamp) - new Date(b.timestamp));
    }
  }

  removeOrder(orderId) {
    const order = this.orderMap.get(orderId);
    if (!order) return null;

    this.orderMap.delete(orderId);
    const list = order.type === ORDER_TYPES.BUY ? this.buyOrders : this.sellOrders;
    const idx = list.findIndex((o) => o.orderId === orderId);
    if (idx !== -1) list.splice(idx, 1);

    return order;
  }

  getSnapshot(depth = 10) {
    const aggregate = (orders, type) => {
      const levels = new Map();
      for (const o of orders) {
        const remaining = o.quantity - (o.filledQuantity || 0);
        if (remaining <= 0) continue;
        levels.set(o.price, (levels.get(o.price) || 0) + remaining);
      }
      const sorted = [...levels.entries()]
        .map(([price, quantity]) => ({ price, quantity, type }))
        .sort((a, b) => (type === ORDER_TYPES.BUY ? b.price - a.price : a.price - b.price));
      return sorted.slice(0, depth);
    };

    return {
      symbol: this.symbol,
      bids: aggregate(this.buyOrders, ORDER_TYPES.BUY),
      asks: aggregate(this.sellOrders, ORDER_TYPES.SELL),
      bestBid: this.buyOrders.length ? this.buyOrders[0].price : null,
      bestAsk: this.sellOrders.length ? this.sellOrders[0].price : null,
      spread: this.getSpread(),
      timestamp: new Date().toISOString(),
    };
  }

  getSpread() {
    const bestBid = this.buyOrders.length ? this.buyOrders[0].price : null;
    const bestAsk = this.sellOrders.length ? this.sellOrders[0].price : null;
    if (bestBid && bestAsk) return bestAsk - bestBid;
    return null;
  }

  canMatch() {
    if (!this.buyOrders.length || !this.sellOrders.length) return false;
    return this.buyOrders[0].price >= this.sellOrders[0].price;
  }

  getTopBuy() {
    return this.buyOrders[0] || null;
  }

  getTopSell() {
    return this.sellOrders[0] || null;
  }

  reduceOrderQuantity(orderId, qty) {
    const order = this.orderMap.get(orderId);
    if (!order) return;

    order.filledQuantity = (order.filledQuantity || 0) + qty;

    if (order.filledQuantity >= order.quantity) {
      this.removeOrder(orderId);
    }
  }
}

export class MatchingEngine {
  constructor() {
    this.books = new Map();
  }

  getBook(symbol) {
    const sym = symbol.toUpperCase();
    if (!this.books.has(sym)) {
      this.books.set(sym, new OrderBook(sym));
    }
    return this.books.get(sym);
  }

  /**
   * Process incoming order and return array of executed trades
   */
  processOrder(order) {
    const book = this.getBook(order.symbol);
    const trades = [];

    book.addOrder({ ...order, filledQuantity: 0, timestamp: order.timestamp || new Date().toISOString() });

    while (book.canMatch()) {
      const buyOrder = book.getTopBuy();
      const sellOrder = book.getTopSell();

      const buyRemaining = buyOrder.quantity - (buyOrder.filledQuantity || 0);
      const sellRemaining = sellOrder.quantity - (sellOrder.filledQuantity || 0);
      const matchQty = Math.min(buyRemaining, sellRemaining);

      const tradePrice = sellOrder.timestamp <= buyOrder.timestamp ? sellOrder.price : buyOrder.price;

      trades.push({
        symbol: order.symbol,
        quantity: matchQty,
        price: tradePrice,
        buyOrder: {
          orderId: buyOrder.orderId,
          userId: buyOrder.userId,
          price: buyOrder.price,
        },
        sellOrder: {
          orderId: sellOrder.orderId,
          userId: sellOrder.userId,
          price: sellOrder.price,
        },
        timestamp: new Date().toISOString(),
      });

      book.reduceOrderQuantity(buyOrder.orderId, matchQty);
      book.reduceOrderQuantity(sellOrder.orderId, matchQty);
    }

    return trades;
  }

  cancelOrder(orderId, symbol) {
    const book = this.getBook(symbol);
    return book.removeOrder(orderId);
  }

  getOrderBookSnapshot(symbol, depth = 10) {
    return this.getBook(symbol).getSnapshot(depth);
  }

  getAllSnapshots(depth = 5) {
    const snapshots = {};
    for (const [symbol, book] of this.books) {
      snapshots[symbol] = book.getSnapshot(depth);
    }
    return snapshots;
  }
}
