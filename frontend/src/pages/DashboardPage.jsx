import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Grid, Box, Typography, TextField, Button, Chip, Snackbar, Alert } from '@mui/material';
import Navbar from '../components/Navbar';
import StockCard, { StatCard } from '../components/StockCard';
import OrderBook from '../components/OrderBook';
import TradePanel from '../components/TradePanel';
import PriceChart from '../components/PriceChart';
import Watchlist, { WatchlistToggle } from '../components/Watchlist';
import { fetchMarketData, fetchStockTrades, setSelectedSymbol, updateLivePrice, addRecentTrade } from '../store/slices/marketSlice';
import { fetchPortfolio, fetchActiveOrders } from '../store/slices/portfolioSlice';
import { addNotification, updateOrderBook } from '../store/slices/notificationSlice';
import { connectSocket, subscribeMarket, subscribeOrderBook, registerAlerts } from '../services/socket';
import api, { formatINR } from '../services/api';

export default function DashboardPage() {
  const dispatch = useDispatch();
  const { stocks, selectedSymbol, recentTrades } = useSelector((s) => s.market);
  const { data: portfolio } = useSelector((s) => s.portfolio);
  const { user } = useSelector((s) => s.auth);
  const { orderBook, items: notifications } = useSelector((s) => s.notifications);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [orderBookData, setOrderBookData] = useState(null);
  const [snack, setSnack] = useState(null);
  const [alertForm, setAlertForm] = useState({ targetPrice: '', condition: 'ABOVE' });

  useEffect(() => {
    dispatch(fetchMarketData());
    dispatch(fetchPortfolio());
    dispatch(fetchActiveOrders());
  }, [dispatch]);

  useEffect(() => {
    if (!user?.id) return;
    const socket = connectSocket(user.id);
    if (user.priceAlerts) registerAlerts(user.id, user.priceAlerts);

    socket.on('market:price', (data) => dispatch(updateLivePrice(data)));
    socket.on('market:update', (data) => dispatch(addRecentTrade(data)));
    socket.on('trade', (trade) => {
      dispatch(addRecentTrade(trade));
      dispatch(fetchPortfolio());
      dispatch(fetchActiveOrders());
      // Refresh the order book for the traded symbol
      if (trade.symbol) {
        api.get(`/orderbook/${trade.symbol}`).then(({ data }) => {
          setOrderBookData(data.data);
        }).catch(() => {});
      }
    });
    socket.on('orderbook:update', (data) => {
      dispatch(updateOrderBook(data));
      setOrderBookData(data);
    });
    socket.on('notification', (notif) => {
      dispatch(addNotification(notif));
      setSnack(notif.message);
    });

    return () => socket.off();
  }, [user, dispatch]);

  useEffect(() => {
    if (!selectedSymbol) return;
    dispatch(fetchStockTrades(selectedSymbol));
    subscribeMarket(selectedSymbol);
    subscribeOrderBook(selectedSymbol);

    api.get(`/orderbook/${selectedSymbol}`).then(({ data }) => {
      setOrderBookData(data.data);
    });
  }, [selectedSymbol, dispatch]);

  const selectedStock = stocks.find((s) => s.symbol === selectedSymbol);

  const handleAddAlert = async () => {
    await api.post('/auth/alerts', {
      stock: selectedSymbol,
      condition: alertForm.condition,
      targetPrice: Number(alertForm.targetPrice),
    });
    setSnack(`Alert set: ${selectedSymbol} ${alertForm.condition} ₹${alertForm.targetPrice}`);
  };

  return (
    <Box minHeight="100vh" bgcolor="background.default">
      <Navbar drawerOpen={drawerOpen} setDrawerOpen={setDrawerOpen} />
      <Box p={3}>
        <Grid container spacing={2} mb={3}>
          <Grid item xs={6} sm={3}>
            <StatCard title="Portfolio Value" value={formatINR(portfolio?.totalValue)} />
          </Grid>
          <Grid item xs={6} sm={3}>
            <StatCard title="Cash Balance" value={formatINR(portfolio?.cashBalance)} />
          </Grid>
          <Grid item xs={6} sm={3}>
            <StatCard title="Total P&L" value={formatINR(portfolio?.totalPnL)}
              color={(portfolio?.totalPnL || 0) >= 0 ? 'success.main' : 'error.main'} />
          </Grid>
          <Grid item xs={6} sm={3}>
            <StatCard title="Holdings Value" value={formatINR(portfolio?.holdingsValue)} />
          </Grid>
        </Grid>

        <Typography variant="h6" gutterBottom>Market Overview</Typography>
        <Grid container spacing={1} mb={3}>
          {stocks.map((stock) => (
            <Grid item xs={6} sm={4} md={2.4} key={stock.symbol}>
              <StockCard
                stock={stock}
                selected={stock.symbol === selectedSymbol}
                onClick={() => dispatch(setSelectedSymbol(stock.symbol))}
              />
            </Grid>
          ))}
        </Grid>

        {selectedStock && (
          <Box mb={2} display="flex" alignItems="center" gap={1}>
            <Typography variant="h5" fontWeight={700}>{selectedSymbol}</Typography>
            <WatchlistToggle symbol={selectedSymbol} />
            <Box display="flex" gap={2} flexWrap="wrap" ml={1}>
              <Chip label={`High: ${formatINR(selectedStock.high)}`} size="small" />
              <Chip label={`Low: ${formatINR(selectedStock.low)}`} size="small" />
              <Chip label={`Vol: ${selectedStock.volume || 0}`} size="small" />
            </Box>
          </Box>
        )}

        <Grid container spacing={3}>
          <Grid item xs={12} md={4}>
            <TradePanel symbol={selectedSymbol} onOrderSuccess={(sym) => {
              api.get(`/orderbook/${sym}`).then(({ data }) => {
                setOrderBookData(data.data);
              }).catch(() => {});
              dispatch(fetchPortfolio());
            }} />
            <Box mt={2}>
              <Typography variant="subtitle2" gutterBottom>Price Alert</Typography>
              <Box display="flex" gap={1}>
                <TextField size="small" label="Target ₹" type="number" value={alertForm.targetPrice}
                  onChange={(e) => setAlertForm({ ...alertForm, targetPrice: e.target.value })} />
                <Button variant="outlined" onClick={handleAddAlert}>Set Alert</Button>
              </Box>
            </Box>
          </Grid>
          <Grid item xs={12} md={4}>
            <OrderBook orderBook={orderBookData || orderBook} />
          </Grid>
          <Grid item xs={12} md={4}>
            <Watchlist />
            <Box mt={2}>
              <PriceChart trades={recentTrades[selectedSymbol]} symbol={selectedSymbol} />
            </Box>
          </Grid>
        </Grid>
      </Box>

      <Snackbar open={!!snack} autoHideDuration={4000} onClose={() => setSnack(null)}>
        <Alert severity="info" onClose={() => setSnack(null)}>{snack}</Alert>
      </Snackbar>
    </Box>
  );
}
