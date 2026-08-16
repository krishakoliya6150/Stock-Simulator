import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  AppBar, Toolbar, Typography, Button, Box, IconButton, Badge, Drawer,
  List, ListItem, ListItemText, Divider, Chip,
} from '@mui/material';
import {
  ShowChart, AccountBalanceWallet, ListAlt, Notifications, Logout, Menu as MenuIcon,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { logout } from '../store/slices/authSlice';
import { disconnectSocket } from '../services/socket';

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: <ShowChart /> },
  { label: 'Portfolio', path: '/portfolio', icon: <AccountBalanceWallet /> },
  { label: 'Orders', path: '/orders', icon: <ListAlt /> },
];

export default function Navbar({ drawerOpen, setDrawerOpen }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((s) => s.auth);
  const { items } = useSelector((s) => s.notifications);

  const handleLogout = async () => {
    await dispatch(logout());
    disconnectSocket();
    navigate('/login');
  };

  return (
    <>
      <AppBar position="sticky" elevation={0} sx={{ borderBottom: '1px solid rgba(255,255,255,0.08)', bgcolor: 'background.paper' }}>
        <Toolbar>
          <IconButton edge="start" onClick={() => setDrawerOpen(true)} sx={{ mr: 1, display: { md: 'none' } }}>
            <MenuIcon />
          </IconButton>
          <ShowChart sx={{ color: 'primary.main', mr: 1 }} />
          <Typography variant="h6" sx={{ flexGrow: 1, fontWeight: 700 }}>
            StockSim <Chip label="NSE" size="small" color="primary" variant="outlined" sx={{ ml: 1, height: 20 }} />
          </Typography>
          <Box sx={{ display: { xs: 'none', md: 'flex' }, gap: 1 }}>
            {navItems.map((item) => (
              <Button
                key={item.path}
                startIcon={item.icon}
                onClick={() => navigate(item.path)}
                variant={location.pathname === item.path ? 'contained' : 'text'}
                color={location.pathname === item.path ? 'primary' : 'inherit'}
              >
                {item.label}
              </Button>
            ))}
          </Box>
          <IconButton color="inherit" sx={{ ml: 1 }}>
            <Badge badgeContent={items.filter((n) => !n.read).length} color="error">
              <Notifications />
            </Badge>
          </IconButton>
          <Typography variant="body2" sx={{ ml: 2, display: { xs: 'none', sm: 'block' } }}>
            {user?.name}
          </Typography>
          <IconButton onClick={handleLogout} color="inherit" sx={{ ml: 1 }}>
            <Logout />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)}>
        <Box sx={{ width: 250, pt: 2 }}>
          <Typography variant="h6" sx={{ px: 2, mb: 2 }}>Menu</Typography>
          <List>
            {navItems.map((item) => (
              <ListItem button key={item.path} onClick={() => { navigate(item.path); setDrawerOpen(false); }}>
                <ListItemText primary={item.label} />
              </ListItem>
            ))}
          </List>
          <Divider />
          <ListItem button onClick={handleLogout}>
            <ListItemText primary="Logout" />
          </ListItem>
        </Box>
      </Drawer>
    </>
  );
}
