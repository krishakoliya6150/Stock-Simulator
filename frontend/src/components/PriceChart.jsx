import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Card, CardContent, Typography, Box } from '@mui/material';
import { formatINR } from '../services/api';

export default function PriceChart({ trades, symbol }) {
  const chartData = (trades || [])
    .slice()
    .reverse()
    .map((t, i) => ({
      index: i,
      price: t.price,
      time: new Date(t.timestamp).toLocaleTimeString(),
    }));

  if (!chartData.length) {
    return (
      <Card>
        <CardContent>
          <Typography variant="h6" gutterBottom>{symbol} Price Chart</Typography>
          <Box height={200} display="flex" alignItems="center" justifyContent="center">
            <Typography color="text.secondary">No trade data yet</Typography>
          </Box>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent>
        <Typography variant="h6" gutterBottom>{symbol} Recent Trades</Typography>
        <ResponsiveContainer width="100%" height={250}>
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="priceGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#00c853" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#00c853" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
            <XAxis dataKey="time" tick={{ fontSize: 10 }} />
            <YAxis domain={['auto', 'auto']} tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${v}`} />
            <Tooltip formatter={(v) => formatINR(v)} />
            <Area type="monotone" dataKey="price" stroke="#00c853" fill="url(#priceGradient)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
