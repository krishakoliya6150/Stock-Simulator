import { useDispatch, useSelector } from 'react-redux';
import { Card, CardContent, Typography, Chip, Box, IconButton } from '@mui/material';
import { Star, StarBorder } from '@mui/icons-material';
import { setSelectedSymbol } from '../store/slices/marketSlice';
import { formatINR } from '../services/api';
import api from '../services/api';
import { fetchProfile } from '../store/slices/authSlice';

export default function Watchlist() {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const { stocks, selectedSymbol } = useSelector((s) => s.market);
  const watchlist = user?.watchlist || [];

  const toggleWatchlist = async (symbol) => {
    if (watchlist.includes(symbol)) {
      await api.delete(`/auth/watchlist/${symbol}`);
    } else {
      await api.post('/auth/watchlist', { symbol });
    }
    dispatch(fetchProfile());
  };

  const watchlistStocks = stocks.filter((s) => watchlist.includes(s.symbol));

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>Watchlist</Typography>
        {watchlistStocks.length === 0 ? (
          <Typography variant="caption" color="text.secondary">
            Click the star on any stock to add to watchlist
          </Typography>
        ) : (
          watchlistStocks.map((stock) => (
            <Box
              key={stock.symbol}
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              py={0.5}
              sx={{ cursor: 'pointer', '&:hover': { bgcolor: 'rgba(255,255,255,0.04)' }, borderRadius: 1, px: 1 }}
              onClick={() => dispatch(setSelectedSymbol(stock.symbol))}
            >
              <Box>
                <Chip label={stock.symbol} size="small" color={stock.symbol === selectedSymbol ? 'primary' : 'default'} />
                <Typography variant="body2" display="inline" ml={1}>{formatINR(stock.currentPrice)}</Typography>
              </Box>
              <IconButton size="small" onClick={(e) => { e.stopPropagation(); toggleWatchlist(stock.symbol); }}>
                <Star color="warning" fontSize="small" />
              </IconButton>
            </Box>
          ))
        )}
      </CardContent>
    </Card>
  );
}

export function WatchlistToggle({ symbol }) {
  const dispatch = useDispatch();
  const { user } = useSelector((s) => s.auth);
  const inWatchlist = user?.watchlist?.includes(symbol);

  const toggle = async () => {
    if (inWatchlist) {
      await api.delete(`/auth/watchlist/${symbol}`);
    } else {
      await api.post('/auth/watchlist', { symbol });
    }
    dispatch(fetchProfile());
  };

  return (
    <IconButton size="small" onClick={toggle}>
      {inWatchlist ? <Star color="warning" /> : <StarBorder />}
    </IconButton>
  );
}
