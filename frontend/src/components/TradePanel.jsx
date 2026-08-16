import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Card, CardContent, Typography, TextField, Button, ToggleButton, ToggleButtonGroup,
  Box, Alert, Grid, InputAdornment,
} from '@mui/material';
import { placeOrder, clearOrderError, fetchPortfolio, fetchActiveOrders } from '../store/slices/portfolioSlice';

// Base prices as fallback when market data hasn't loaded yet
const BASE_PRICES = {
  TCS: 3500, RELIANCE: 2450, INFY: 1450, HDFCBANK: 1650,
  ICICIBANK: 980, SBIN: 620, WIPRO: 420, ITC: 450,
  BHARTIARTL: 1180, LT: 3200,
};

export default function TradePanel({ symbol, onOrderSuccess }) {
  const dispatch = useDispatch();
  const { loading, orderError } = useSelector((s) => s.portfolio);
  const stock = useSelector((s) => s.market.stocks.find((st) => st.symbol === symbol));

  // Use live market price → fallback to base price so the field is never empty
  const getDefaultPrice = () => stock?.currentPrice || BASE_PRICES[symbol] || '';

  const [type, setType] = useState('BUY');
  const [quantity, setQuantity] = useState(1);
  const [price, setPrice] = useState(getDefaultPrice);
  const [successMsg, setSuccessMsg] = useState('');
  const [validationError, setValidationError] = useState('');

  // Update price whenever the selected symbol or live price changes
  useEffect(() => {
    setPrice(getDefaultPrice());
    setSuccessMsg('');
    setValidationError('');
    dispatch(clearOrderError());
  }, [symbol, stock?.currentPrice]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError('');
    setSuccessMsg('');

    const numPrice = Number(price);
    const numQty = Number(quantity);

    if (!numPrice || numPrice <= 0) {
      setValidationError('Please enter a valid price');
      return;
    }
    if (!numQty || numQty < 1) {
      setValidationError('Quantity must be at least 1');
      return;
    }
    if (!symbol) {
      setValidationError('Please select a stock first');
      return;
    }

    const result = await dispatch(placeOrder({ stock: symbol, type, quantity: numQty, price: numPrice }));
    if (placeOrder.fulfilled.match(result)) {
      dispatch(fetchPortfolio());
      dispatch(fetchActiveOrders());
      setQuantity(1);
      setPrice(getDefaultPrice());
      setSuccessMsg(`${type} order placed: ${numQty} × ${symbol} @ ₹${numPrice}`);
      if (onOrderSuccess) onOrderSuccess(symbol);
    }
  };

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>
          Place Order — {symbol}
          {stock?.currentPrice && (
            <Typography component="span" variant="body2" color="text.secondary" sx={{ ml: 1 }}>
              LTP: ₹{stock.currentPrice}
            </Typography>
          )}
        </Typography>

        {(orderError || validationError) && (
          <Alert severity="error" onClose={() => { dispatch(clearOrderError()); setValidationError(''); }} sx={{ mb: 2 }}>
            {orderError || validationError}
          </Alert>
        )}
        {successMsg && (
          <Alert severity="success" onClose={() => setSuccessMsg('')} sx={{ mb: 2 }}>
            {successMsg}
          </Alert>
        )}

        <Box component="form" onSubmit={handleSubmit}>
          <ToggleButtonGroup
            value={type}
            exclusive
            onChange={(_, v) => { if (v) { setType(v); setSuccessMsg(''); dispatch(clearOrderError()); } }}
            fullWidth
            sx={{ mb: 2 }}
          >
            <ToggleButton value="BUY" color="success">BUY</ToggleButton>
            <ToggleButton value="SELL" color="error">SELL</ToggleButton>
          </ToggleButtonGroup>

          <Grid container spacing={2}>
            <Grid item xs={6}>
              <TextField
                label="Quantity"
                type="number"
                fullWidth
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                inputProps={{ min: 1, step: 1 }}
                required
              />
            </Grid>
            <Grid item xs={6}>
              <TextField
                label="Price"
                type="number"
                fullWidth
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                inputProps={{ min: 0.01, step: 0.01 }}
                InputProps={{ startAdornment: <InputAdornment position="start">₹</InputAdornment> }}
                required
              />
            </Grid>
          </Grid>

          {price && quantity && (
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
              Total: ₹{(Number(price) * Number(quantity)).toLocaleString('en-IN')}
            </Typography>
          )}

          <Button
            type="submit"
            fullWidth
            variant="contained"
            color={type === 'BUY' ? 'success' : 'error'}
            disabled={loading || !symbol || !price}
            sx={{ mt: 2 }}
          >
            {loading ? 'Placing...' : `${type} ${symbol}`}
          </Button>
        </Box>
      </CardContent>
    </Card>
  );
}
