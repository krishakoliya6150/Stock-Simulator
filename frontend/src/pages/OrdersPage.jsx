import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Card, CardContent, Typography, Table, TableBody, TableCell,
  TableHead, TableRow, Chip, IconButton, Tabs, Tab,
} from '@mui/material';
import { Cancel } from '@mui/icons-material';
import { useState } from 'react';
import Navbar from '../components/Navbar';
import { fetchOrders, fetchActiveOrders, cancelOrder } from '../store/slices/portfolioSlice';
import { formatINR } from '../services/api';

const statusColor = {
  PENDING: 'warning',
  PARTIALLY_FILLED: 'info',
  FILLED: 'success',
  CANCELLED: 'default',
};

export default function OrdersPage() {
  const dispatch = useDispatch();
  const { orders, activeOrders } = useSelector((s) => s.portfolio);
  const [tab, setTab] = useState(0);

  useEffect(() => {
    dispatch(fetchActiveOrders());
    dispatch(fetchOrders());
  }, [dispatch]);

  const handleCancel = (orderId) => {
    dispatch(cancelOrder(orderId)).then(() => {
      dispatch(fetchActiveOrders());
      dispatch(fetchOrders());
    });
  };

  const displayOrders = tab === 0 ? activeOrders : orders;

  return (
    <Box minHeight="100vh" bgcolor="background.default">
      <Navbar drawerOpen={false} setDrawerOpen={() => {}} />
      <Box p={3}>
        <Typography variant="h5" fontWeight={700} gutterBottom>Orders</Typography>
        <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 2 }}>
          <Tab label={`Active (${activeOrders.length})`} />
          <Tab label="All Orders" />
        </Tabs>
        <Card>
          <CardContent>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Order ID</TableCell>
                  <TableCell>Symbol</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell align="right">Qty</TableCell>
                  <TableCell align="right">Filled</TableCell>
                  <TableCell align="right">Price</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Time</TableCell>
                  <TableCell />
                </TableRow>
              </TableHead>
              <TableBody>
                {displayOrders.map((o) => (
                  <TableRow key={o.orderId}>
                    <TableCell><Typography variant="caption">{o.orderId}</Typography></TableCell>
                    <TableCell>{o.symbol}</TableCell>
                    <TableCell>
                      <Chip label={o.type} size="small" color={o.type === 'BUY' ? 'success' : 'error'} />
                    </TableCell>
                    <TableCell align="right">{o.quantity}</TableCell>
                    <TableCell align="right">{o.filledQuantity || 0}</TableCell>
                    <TableCell align="right">{formatINR(o.price)}</TableCell>
                    <TableCell><Chip label={o.status} size="small" color={statusColor[o.status] || 'default'} /></TableCell>
                    <TableCell>{new Date(o.createdAt).toLocaleString()}</TableCell>
                    <TableCell>
                      {['PENDING', 'PARTIALLY_FILLED'].includes(o.status) && (
                        <IconButton size="small" color="error" onClick={() => handleCancel(o.orderId)}>
                          <Cancel fontSize="small" />
                        </IconButton>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {!displayOrders.length && (
                  <TableRow>
                    <TableCell colSpan={9}><Typography color="text.secondary">No orders found</Typography></TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
