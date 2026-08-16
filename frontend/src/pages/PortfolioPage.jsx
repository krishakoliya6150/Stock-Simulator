import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Grid, Card, CardContent, Typography, Table, TableBody, TableCell,
  TableHead, TableRow, Chip,
} from '@mui/material';
import Navbar from '../components/Navbar';
import { StatCard } from '../components/StockCard';
import { fetchPortfolio, fetchTradeHistory } from '../store/slices/portfolioSlice';
import { formatINR } from '../services/api';

export default function PortfolioPage() {
  const dispatch = useDispatch();
  const { data: portfolio, tradeHistory } = useSelector((s) => s.portfolio);

  useEffect(() => {
    dispatch(fetchPortfolio());
    dispatch(fetchTradeHistory());
  }, [dispatch]);

  return (
    <Box minHeight="100vh" bgcolor="background.default">
      <Navbar drawerOpen={false} setDrawerOpen={() => {}} />
      <Box p={3}>
        <Typography variant="h5" fontWeight={700} gutterBottom>Portfolio</Typography>
        <Grid container spacing={2} mb={3}>
          <Grid item xs={12} sm={4}>
            <StatCard title="Total Value" value={formatINR(portfolio?.totalValue)} />
          </Grid>
          <Grid item xs={12} sm={4}>
            <StatCard title="Unrealized P&L" value={formatINR(portfolio?.unrealizedPnL)}
              color={(portfolio?.unrealizedPnL || 0) >= 0 ? 'success.main' : 'error.main'} />
          </Grid>
          <Grid item xs={12} sm={4}>
            <StatCard title="Realized P&L" value={formatINR(portfolio?.realizedPnL)}
              color={(portfolio?.realizedPnL || 0) >= 0 ? 'success.main' : 'error.main'} />
          </Grid>
        </Grid>

        <Card sx={{ mb: 3 }}>
          <CardContent>
            <Typography variant="h6" gutterBottom>Holdings</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Symbol</TableCell>
                  <TableCell align="right">Qty</TableCell>
                  <TableCell align="right">Avg Price</TableCell>
                  <TableCell align="right">Current</TableCell>
                  <TableCell align="right">Value</TableCell>
                  <TableCell align="right">P&L</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {(portfolio?.holdings || []).map((h) => (
                  <TableRow key={h.symbol}>
                    <TableCell><Chip label={h.symbol} size="small" /></TableCell>
                    <TableCell align="right">{h.quantity}</TableCell>
                    <TableCell align="right">{formatINR(h.avgPrice)}</TableCell>
                    <TableCell align="right">{formatINR(h.currentPrice)}</TableCell>
                    <TableCell align="right">{formatINR(h.marketValue)}</TableCell>
                    <TableCell align="right" sx={{ color: h.pnl >= 0 ? 'success.main' : 'error.main' }}>
                      {formatINR(h.pnl)} ({h.pnlPercent}%)
                    </TableCell>
                  </TableRow>
                ))}
                {!portfolio?.holdings?.length && (
                  <TableRow>
                    <TableCell colSpan={6}><Typography color="text.secondary">No holdings yet. Start trading!</Typography></TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <Typography variant="h6" gutterBottom>Trade History</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Symbol</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell align="right">Qty</TableCell>
                  <TableCell align="right">Price</TableCell>
                  <TableCell align="right">Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {tradeHistory.map((t) => (
                  <TableRow key={t.tradeId}>
                    <TableCell>{new Date(t.timestamp).toLocaleString()}</TableCell>
                    <TableCell>{t.symbol}</TableCell>
                    <TableCell>
                      <Chip label={t.type} size="small" color={t.type === 'BUY' ? 'success' : 'error'} />
                    </TableCell>
                    <TableCell align="right">{t.quantity}</TableCell>
                    <TableCell align="right">{formatINR(t.price)}</TableCell>
                    <TableCell align="right">{formatINR(t.totalAmount)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
