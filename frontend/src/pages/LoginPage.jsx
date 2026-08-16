import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Box, Card, CardContent, TextField, Button, Typography, Alert, Container, Paper, Link,
} from '@mui/material';
import { ShowChart } from '@mui/icons-material';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
import { login, register, clearError } from '../store/slices/authSlice';

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((s) => s.auth);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const action = isRegister ? register(form) : login({ email: form.email, password: form.password });
    const result = await dispatch(action);
    if (login.fulfilled.match(result) || register.fulfilled.match(result)) {
      navigate('/dashboard');
    }
  };

  return (
    <Box minHeight="100vh" display="flex" alignItems="center" bgcolor="background.default">
      <Container maxWidth="sm">
        <Paper elevation={0} sx={{ p: 4, borderRadius: 3, border: '1px solid rgba(255,255,255,0.08)' }}>
          <Box textAlign="center" mb={3}>
            <ShowChart sx={{ fontSize: 48, color: 'primary.main' }} />
            <Typography variant="h4" fontWeight={700} gutterBottom>StockSim</Typography>
            <Typography color="text.secondary">Virtual Stock Exchange — Trade with ₹10,00,000</Typography>
          </Box>
          {error && (
            <Alert severity="error" onClose={() => dispatch(clearError())} sx={{ mb: 2 }}>{error}</Alert>
          )}
          <Box component="form" onSubmit={handleSubmit}>
            {isRegister && (
              <TextField label="Full Name" fullWidth margin="normal" required
                value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            )}
            <TextField label="Email" type="email" fullWidth margin="normal" required
              value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <TextField label="Password" type="password" fullWidth margin="normal" required
              value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
            <Button type="submit" fullWidth variant="contained" size="large" disabled={loading} sx={{ mt: 2 }}>
              {loading ? 'Please wait...' : isRegister ? 'Create Account' : 'Sign In'}
            </Button>
          </Box>
          <Typography textAlign="center" mt={2}>
            {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
            <Link component="button" onClick={() => { setIsRegister(!isRegister); dispatch(clearError()); }}>
              {isRegister ? 'Sign In' : 'Register'}
            </Link>
          </Typography>
        </Paper>
      </Container>
    </Box>
  );
}
