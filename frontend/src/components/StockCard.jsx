import { Card, CardContent, Typography, Box, Grid } from '@mui/material';
import { TrendingUp, TrendingDown } from '@mui/icons-material';
import { formatINR } from '../services/api';

export default function StockCard({ stock, selected, onClick }) {
  const isPositive = (stock.change || 0) >= 0;
  const price = stock.currentPrice || stock.livePrices?.currentPrice;

  return (
    <Card
      onClick={onClick}
      sx={{
        cursor: 'pointer',
        transition: 'all 0.2s',
        border: selected ? '2px solid' : '1px solid rgba(255,255,255,0.08)',
        borderColor: selected ? 'primary.main' : 'rgba(255,255,255,0.08)',
        '&:hover': { transform: 'translateY(-2px)', boxShadow: 4 },
      }}
    >
      <CardContent sx={{ py: 1.5, '&:last-child': { pb: 1.5 } }}>
        <Box display="flex" justifyContent="space-between" alignItems="center">
          <Typography variant="subtitle2" fontWeight={700}>{stock.symbol}</Typography>
          {isPositive ? <TrendingUp color="success" fontSize="small" /> : <TrendingDown color="error" fontSize="small" />}
        </Box>
        <Typography variant="caption" color="text.secondary" noWrap>{stock.name}</Typography>
        <Typography variant="h6" fontWeight={600} sx={{ mt: 0.5 }}>
          {formatINR(price)}
        </Typography>
        <Typography variant="caption" color={isPositive ? 'success.main' : 'error.main'}>
          {isPositive ? '+' : ''}{(stock.changePercent || 0).toFixed(2)}%
        </Typography>
      </CardContent>
    </Card>
  );
}

export function StatCard({ title, value, subtitle, color }) {
  return (
    <Card>
      <CardContent>
        <Typography variant="caption" color="text.secondary">{title}</Typography>
        <Typography variant="h5" fontWeight={700} color={color}>{value}</Typography>
        {subtitle && <Typography variant="caption" color="text.secondary">{subtitle}</Typography>}
      </CardContent>
    </Card>
  );
}
