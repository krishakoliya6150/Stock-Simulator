# Stock Exchange Simulator

A production-grade, full-stack **Stock Exchange Simulator** inspired by NSE/Nasdaq architecture. Trade virtual stocks in real time using a distributed microservices backend with Apache Kafka event streaming, Redis caching, MongoDB persistence, and Socket.IO WebSockets.

![Architecture](https://img.shields.io/badge/Architecture-Microservices-blue)
![Kafka](https://img.shields.io/badge/Message_Broker-Kafka-black)
![Node.js](https://img.shields.io/badge/Backend-Node.js-green)
![React](https://img.shields.io/badge/Frontend-React-61DAFB)

## Features

- **Real-time order matching engine** with price-time priority
- **7 microservices** communicating via Apache Kafka
- **Live market data** — prices, volume, high/low, order book
- **WebSocket notifications** — trade fills, cancellations, price alerts
- **Virtual trading** — each user starts with **₹10,00,000** cash
- **Portfolio tracking** — holdings, P&L, trade history
- **Watchlist & price alerts**
- **JWT auth** with HTTP-only cookies
- **Redis caching** for market data, order books, sessions, rate limiting

## Architecture

```
┌─────────────┐     ┌──────────────┐     ┌─────────────────┐
│   React     │────▶│  API Gateway │────▶│  Auth Service   │
│  Frontend   │     │   (3000)     │     │    (3001)       │
└──────┬──────┘     └──────┬───────┘     └─────────────────┘
       │                   │
       │ Socket.IO         ├──▶ Portfolio Service (3002)
       │                   ├──▶ Order Service (3003)
       ▼                   └──▶ Market Data Service (3005)
┌─────────────┐
│ Notification│◀── Kafka ◀── Matching Engine (3004)
│ Service     │
│   (3006)    │
└─────────────┘

Kafka Topics: orders-created | orders-cancelled | trade-executed | market-updated | notifications
```

### Order Flow

1. User places order → **Order Service** validates & publishes to `orders-created`
2. **Matching Engine** consumes order, matches against order book (price-time priority)
3. On match → publishes `trade-executed` event
4. **Portfolio Service** updates balances & holdings
5. **Market Data Service** updates prices, volume, OHLC
6. **Notification Service** pushes WebSocket updates to clients

## Tech Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | React, Material UI, Redux Toolkit, React Router, Socket.IO Client, Recharts |
| Backend | Node.js, Express |
| Database | MongoDB |
| Message Broker | Apache Kafka |
| Cache | Redis |
| Real-time | Socket.IO |
| Auth | JWT, bcrypt, HTTP-only cookies |

## Prerequisites

- **Node.js** 18+
- **Docker** & Docker Compose (for MongoDB, Redis, Kafka)

## Quick Start

### 1. Start Infrastructure

```bash
docker-compose up -d
```

This starts MongoDB (27017), Redis (6379), Zookeeper (2181), and Kafka (9092).

### 2. Install Dependencies

```bash
cp .env.example .env
npm install
```

### 3. Run All Services

```bash
npm run dev
```

Or run services and frontend separately:

```bash
npm run dev:services   # All backend microservices
npm run dev -w frontend # React dev server
```

### 4. Open the App

Visit **http://localhost:5173** — register an account and start trading!

## Service Ports

| Service | Port | Health Check |
|---------|------|--------------|
| API Gateway | 3000 | `/health` |
| Auth Service | 3001 | `/health` |
| Portfolio Service | 3002 | `/health` |
| Order Service | 3003 | `/health` |
| Matching Engine | 3004 | `/health` |
| Market Data Service | 3005 | `/health` |
| Notification Service | 3006 | `/health` |
| Frontend | 5173 | — |

## API Endpoints (via Gateway)

### Auth
- `POST /api/auth/register` — Register
- `POST /api/auth/login` — Login
- `POST /api/auth/logout` — Logout
- `GET /api/auth/profile` — User profile

### Trading
- `POST /api/orders` — Place order `{ stock, type, quantity, price }`
- `DELETE /api/orders/:orderId` — Cancel order
- `GET /api/orders` — Order history
- `GET /api/orders/active` — Active orders

### Portfolio
- `GET /api/portfolio` — Portfolio summary
- `GET /api/portfolio/trades` — Trade history

### Market
- `GET /api/market` — All stocks
- `GET /api/market/:symbol` — Single stock
- `GET /api/market/:symbol/trades` — Recent trades
- `GET /api/orderbook/:symbol` — Live order book

## Project Structure

```
StockExchangeSimulator/
├── docker-compose.yml
├── shared/                    # Shared constants, Kafka utils
├── services/
│   ├── api-gateway/
│   ├── auth-service/
│   ├── portfolio-service/
│   ├── order-service/
│   ├── matching-engine/
│   ├── market-data-service/
│   └── notification-service/
└── frontend/
```

Each microservice follows:

```
src/
├── controllers/
├── routes/
├── services/
├── kafka/
├── models/
├── middlewares/
├── sockets/       (notification-service)
├── config/
└── index.js
```

## Matching Engine

Implements **Price-Time Priority**:

- **Buy book**: sorted by highest price first, then earliest timestamp
- **Sell book**: sorted by lowest price first, then earliest timestamp
- **Match condition**: `Highest Buy >= Lowest Sell`
- **Execution price**: resting (passive) order price

## Environment Variables

See [`.env.example`](.env.example) for all configuration options.

## Development Notes

- Kafka topics are auto-created on first publish
- Market data is seeded with 10 NSE-style stocks on startup
- WebSocket server runs on Notification Service (port 3006)
- API Gateway proxies `/api/orders` and `/api/market` to respective services

## License

MIT
