import { Card, CardContent, Typography, Box, Table, TableBody, TableCell, TableHead, TableRow } from '@mui/material';
import { formatINR, formatNumber } from '../services/api';

export default function OrderBook({ orderBook }) {
  if (!orderBook) {
    return (
      <Card>
        <CardContent>
          <Typography color="text.secondary">Loading order book...</Typography>
        </CardContent>
      </Card>
    );
  }

  const bids = orderBook.bids || [];
  const asks = orderBook.asks || [];

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>Order Book — {orderBook.symbol}</Typography>
        {orderBook.spread != null && (
          <Typography variant="caption" color="text.secondary" display="block" mb={2}>
            Spread: {formatINR(orderBook.spread)}
          </Typography>
        )}
        <Box display="flex" gap={2}>
          <Box flex={1}>
            <Typography variant="subtitle2" color="success.main" gutterBottom>Bids (Buy)</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Price</TableCell>
                  <TableCell align="right">Qty</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {bids.map((b, i) => (
                  <TableRow key={i}>
                    <TableCell sx={{ color: 'success.main' }}>{formatINR(b.price)}</TableCell>
                    <TableCell align="right">{formatNumber(b.quantity)}</TableCell>
                  </TableRow>
                ))}
                {!bids.length && (
                  <TableRow><TableCell colSpan={2}><Typography variant="caption" color="text.secondary">No bids</Typography></TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Box>
          <Box flex={1}>
            <Typography variant="subtitle2" color="error.main" gutterBottom>Asks (Sell)</Typography>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Price</TableCell>
                  <TableCell align="right">Qty</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {asks.map((a, i) => (
                  <TableRow key={i}>
                    <TableCell sx={{ color: 'error.main' }}>{formatINR(a.price)}</TableCell>
                    <TableCell align="right">{formatNumber(a.quantity)}</TableCell>
                  </TableRow>
                ))}
                {!asks.length && (
                  <TableRow><TableCell colSpan={2}><Typography variant="caption" color="text.secondary">No asks</Typography></TableCell></TableRow>
                )}
              </TableBody>
            </Table>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
}
