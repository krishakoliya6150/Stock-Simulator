import { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { CircularProgress, Box } from '@mui/material';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import PortfolioPage from './pages/PortfolioPage';
import OrdersPage from './pages/OrdersPage';
import { fetchProfile, clearAuth } from './store/slices/authSlice';
import { connectSocket } from './services/socket';

function PrivateRoute({ children }) {
  const { user, initialized } = useSelector((s) => s.auth);
  if (!initialized) return <Box display="flex" justifyContent="center" mt={10}><CircularProgress /></Box>;
  return user ? children : <Navigate to="/login" />;
}

export default function App() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((s) => s.auth);

  useEffect(() => {
    dispatch(fetchProfile());
    const handler = () => { dispatch(clearAuth()); navigate('/login'); };
    window.addEventListener('auth:logout', handler);
    return () => window.removeEventListener('auth:logout', handler);
  }, [dispatch, navigate]);

  useEffect(() => {
    if (user?.id) connectSocket(user.id);
  }, [user]);

  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/dashboard" element={<PrivateRoute><DashboardPage /></PrivateRoute>} />
      <Route path="/portfolio" element={<PrivateRoute><PortfolioPage /></PrivateRoute>} />
      <Route path="/orders" element={<PrivateRoute><OrdersPage /></PrivateRoute>} />
      <Route path="*" element={<Navigate to="/dashboard" />} />
    </Routes>
  );
}
