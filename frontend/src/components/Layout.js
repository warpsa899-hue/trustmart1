import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  Box,
  Drawer,
  AppBar,
  Toolbar,
  List,
  Typography,
  Divider,
  IconButton,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Badge,
  Avatar,
  Menu,
  MenuItem,
  Select,
  FormControl,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import {
  Menu as MenuIcon,
  Home as HomeIcon,
  Store as StoreIcon,
  ShoppingCart as CartIcon,
  Favorite as FavoriteIcon,
  Person as PersonIcon,
  AdminPanelSettings as AdminIcon,
  Logout as LogoutIcon,
  Notifications as NotificationsIcon,
  FilterList as FilterIcon,
  Dashboard as DashboardIcon,
  Inventory as InventoryIcon,
  AccountBalanceWallet as WalletIcon,
} from '@mui/icons-material';

// Pages
import HomePage from '../pages/HomePage';
import VendorPage from '../pages/VendorPage';
import VendorsListPage from '../pages/VendorsListPage';
import VendorRegistrationPage from '../pages/VendorRegistrationPage';
import VendorDashboardPage from '../pages/VendorDashboardPage';
import ProductPage from '../pages/ProductPage';
import CartPage from '../pages/CartPage';
import CheckoutPage from '../pages/CheckoutPage';
import ProfilePage from '../pages/ProfilePage';
import OrdersPage from '../pages/OrdersPage';
import ComprehensiveAdminDashboard from '../pages/ComprehensiveAdminDashboard';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import FavoritesPage from '../pages/FavoritesPage';
import AboutPage from '../pages/AboutPage';
import ForgotPasswordPage from '../pages/ForgotPasswordPage';
import NotificationsPanel from './NotificationsPanel';

import { logout } from '../store/authSlice';
import { fetchCart } from '../store/cartSlice';
import { useCurrency } from '../contexts/CurrencyContext';

const drawerWidth = 280;

const Layout = () => {
  const theme = useTheme();
  const isMobile = true; // Force mobile support as requested
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();
  
  const { isAuthenticated, user } = useSelector(state => state.auth);
  const { items: cartItems } = useSelector(state => state.cart);
  const { unreadCount } = useSelector(state => state.notifications);
  
  const { currentCurrency, changeCurrency, currencies } = useCurrency();
  
  const [mobileOpen, setMobileOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [userMenuAnchor, setUserMenuAnchor] = useState(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [hasVendorAccount, setHasVendorAccount] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchCart());
    }
  }, [isAuthenticated, dispatch]);

  // Check if user has vendor account
  useEffect(() => {
    const checkVendorStatus = async () => {
      if (isAuthenticated && user) {
        try {
          const token = localStorage.getItem('token');
          const response = await fetch('http://localhost:4000/api/v1/vendors', {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          const data = await response.json();
          const userVendor = data.vendors?.find(v => 
            v.ownerId === user.id || 
            v.ownerId === user.id?.toString() || 
            v.ownerId?.toString() === user.id?.toString()
          );
          setHasVendorAccount(!!userVendor);
        } catch (error) {
          console.log('Error checking vendor status:', error);
          setHasVendorAccount(false);
        }
      } else {
        setHasVendorAccount(false);
      }
    };

    checkVendorStatus();
  }, [isAuthenticated, user, location.pathname]);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleUserMenuOpen = (event) => {
    setUserMenuAnchor(event.currentTarget);
  };

  const handleUserMenuClose = () => {
    setUserMenuAnchor(null);
  };

  const handleLogout = () => {
    dispatch(logout());
    handleUserMenuClose();
    navigate('/login');
  };

  const navigateToPage = (path) => {
    navigate(path);
    if (isMobile) {
      setMobileOpen(false);
    }
  };

  const menuItems = [
    // Show different navigation based on vendor status
    ...(hasVendorAccount ? [
      // Vendor Navigation
      { text: 'Dashboard', icon: <DashboardIcon />, path: '/vendor-dashboard' },
      { text: 'My Products', icon: <InventoryIcon />, path: '/vendor-dashboard' },
      { text: 'Orders', icon: <CartIcon />, path: '/orders' },
      { text: 'Wallet', icon: <WalletIcon />, path: '/vendor-dashboard' },
      { text: 'Profile', icon: <PersonIcon />, path: '/profile' },
      ...(user?.role === 'admin' ? [
        { text: 'Admin Dashboard', icon: <AdminIcon />, path: '/admin' }
      ] : [])
    ] : [
      // Customer Navigation
      { text: 'Home', icon: <HomeIcon />, path: '/' },
      { text: 'Vendors', icon: <StoreIcon />, path: '/vendors' },
      { text: 'Favorites', icon: <FavoriteIcon />, path: '/favorites' },
      { text: 'About Us', icon: <PersonIcon />, path: '/about' },
      ...(isAuthenticated ? [
        { text: 'Cart', icon: <CartIcon />, path: '/cart', badge: cartItems?.length || 0 },
        { text: 'Orders', icon: <PersonIcon />, path: '/orders' },
        { text: 'Profile', icon: <PersonIcon />, path: '/profile' },
        ...(user?.role === 'admin' ? [
          { text: 'Admin Dashboard', icon: <AdminIcon />, path: '/admin' }
        ] : [])
      ] : [])
    ])
  ];

  const drawer = (
    <Box>
      <Toolbar>
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <img 
            src="/logo.png" 
            alt="TrustMart Logo" 
            style={{ height: 40, marginRight: 10 }}
            onError={(e) => {
              e.target.onerror = null;
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'block';
            }}
          />
          <Typography 
            variant="h6" 
            noWrap 
            component="div" 
            sx={{ color: 'white', display: 'none' }}
          >
            TrustMart
          </Typography>
        </Box>
      </Toolbar>
      <Divider />
      <List>
        {menuItems.map((item) => (
          <ListItem key={item.text} disablePadding>
            <ListItemButton 
              onClick={() => navigateToPage(item.path)}
              selected={location.pathname === item.path}
              sx={{
                '&.Mui-selected': {
                  backgroundColor: 'rgba(255, 255, 255, 0.08)',
                },
                '&:hover': {
                  backgroundColor: 'rgba(255, 255, 255, 0.04)',
                }
              }}
            >
              <ListItemIcon sx={{ color: 'white' }}>
                {item.badge ? (
                  <Badge badgeContent={item.badge} color="error">
                    {item.icon}
                  </Badge>
                ) : item.icon}
              </ListItemIcon>
              <ListItemText 
                primary={item.text} 
                sx={{ color: 'white' }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Box>
  );

  return (
    <Box sx={{ display: 'flex' }}>
      <AppBar
        position="fixed"
        sx={{
          width: { md: `calc(100% - ${drawerWidth}px)` },
          ml: { md: `${drawerWidth}px` },
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            aria-label="open drawer"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { md: 'none' } }}
          >
            <MenuIcon />
          </IconButton>

          {/* Filter Toggle Button - only on home page */}
          {location.pathname === '/' && (
            <IconButton
              color="inherit"
              onClick={() => setFiltersOpen(!filtersOpen)}
              sx={{ mr: 2 }}
            >
              <FilterIcon />
            </IconButton>
          )}

          <Box sx={{ flexGrow: 1, display: 'flex', alignItems: 'center' }}>
            {location.pathname === '/' ? (
              <Typography variant="h6" noWrap component="div">Marketplace</Typography>
            ) : location.pathname === '/vendors' ? (
              <Typography variant="h6" noWrap component="div">All Vendors</Typography>
            ) : location.pathname === '/about' ? (
              <Typography variant="h6" noWrap component="div">About Us</Typography>
            ) : location.pathname === '/cart' ? (
              <Typography variant="h6" noWrap component="div">Shopping Cart</Typography>
            ) : location.pathname === '/favorites' ? (
              <Typography variant="h6" noWrap component="div">My Favorites</Typography>
            ) : location.pathname === '/orders' ? (
              <Typography variant="h6" noWrap component="div">My Orders</Typography>
            ) : location.pathname === '/profile' ? (
              <Typography variant="h6" noWrap component="div">My Profile</Typography>
            ) : location.pathname === '/admin' ? (
              <Typography variant="h6" noWrap component="div">Admin Dashboard</Typography>
            ) : (
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <img 
                  src="/logo.png" 
                  alt="TrustMart Logo" 
                  style={{ height: 30, marginRight: 10 }}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'block';
                  }}
                />
                <Typography variant="h6" noWrap component="div">
                  TrustMart
                </Typography>
              </Box>
            )}
          </Box>

          {/* Currency Selector */}
          <FormControl size="small" sx={{ mr: 2, minWidth: 80 }}>
            <Select
              value={currentCurrency}
              onChange={(e) => changeCurrency(e.target.value)}
              sx={{
                color: 'white',
                '& .MuiOutlinedInput-notchedOutline': { border: 'none' },
                '& .MuiSelect-icon': { color: 'white' },
                fontWeight: 'bold'
              }}
            >
              {Object.entries(currencies).map(([code, currency]) => (
                <MenuItem key={code} value={code}>
                  {currency.symbol} {code}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {isAuthenticated && (
            <>
              <IconButton
                color="inherit"
                onClick={() => setNotificationsOpen(true)}
              >
                <Badge badgeContent={unreadCount} color="error">
                  <NotificationsIcon />
                </Badge>
              </IconButton>

              <IconButton
                color="inherit"
                onClick={handleUserMenuOpen}
              >
                <Avatar
                  src={user?.avatar}
                  alt={user?.name}
                  sx={{ width: 32, height: 32 }}
                >
                  {user?.name?.charAt(0)}
                </Avatar>
              </IconButton>

              <Menu
                anchorEl={userMenuAnchor}
                open={Boolean(userMenuAnchor)}
                onClose={handleUserMenuClose}
              >
                <MenuItem onClick={() => { handleUserMenuClose(); navigateToPage('/profile'); }}>
                  <ListItemIcon><PersonIcon /></ListItemIcon>
                  <ListItemText>Profile</ListItemText>
                </MenuItem>
                <MenuItem onClick={handleLogout}>
                  <ListItemIcon><LogoutIcon /></ListItemIcon>
                  <ListItemText>Logout</ListItemText>
                </MenuItem>
              </Menu>
            </>
          )}

          {!isAuthenticated && (
            <Box>
              <IconButton
                color="inherit"
                onClick={() => navigate('/login')}
                sx={{ mr: 1 }}
              >
                Login
              </IconButton>
              <IconButton
                color="inherit"
                onClick={() => navigate('/register')}
              >
                Register
              </IconButton>
            </Box>
          )}
        </Toolbar>
      </AppBar>

      <Box
        component="nav"
        sx={{ width: { md: drawerWidth }, flexShrink: { md: 0 } }}
      >
        <Drawer
          variant="temporary"
          open={mobileOpen}
          onClose={handleDrawerToggle}
          ModalProps={{ keepMounted: true }}
          sx={{
            display: { xs: 'block', md: 'none' },
            '& .MuiDrawer-paper': { 
              boxSizing: 'border-box', 
              width: drawerWidth,
              backgroundColor: '#2d3748'
            },
          }}
        >
          {drawer}
        </Drawer>
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', md: 'block' },
            '& .MuiDrawer-paper': { 
              boxSizing: 'border-box', 
              width: drawerWidth,
              backgroundColor: '#2d3748'
            },
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>

      <Box
        component="main"
        sx={{ 
          flexGrow: 1, 
          p: 3, 
          width: { md: `calc(100% - ${drawerWidth}px)` },
          minHeight: '100vh',
          backgroundColor: '#f7fafc',
          backdropFilter: 'blur(2px)',
          background: 'linear-gradient(135deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.98) 100%)',
          boxShadow: 'inset 0 0 20px rgba(0,0,0,0.02)'
        }}
      >
        <Toolbar />
        <Routes>
          <Route path="/" element={<HomePage filtersOpen={filtersOpen} setFiltersOpen={setFiltersOpen} />} />
          <Route path="/vendors" element={<VendorsListPage />} />
          <Route path="/vendor/:vendorId" element={<VendorPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/product/:productId" element={<ProductPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/favorites" element={<FavoritesPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/admin" element={<ComprehensiveAdminDashboard />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/vendor-registration" element={<VendorRegistrationPage />} />
          <Route path="/vendor-dashboard" element={<VendorDashboardPage />} />
        </Routes>
      </Box>

      {/* Notifications Panel */}
      <NotificationsPanel 
        open={notificationsOpen} 
        onClose={() => setNotificationsOpen(false)} 
      />
    </Box>
  );
};

export default Layout;
