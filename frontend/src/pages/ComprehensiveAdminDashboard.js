import React, { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  Tabs,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Button,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControl,
  InputLabel,
  Select,
  MenuItem,
  Chip,
  Alert,
  CircularProgress,
  Avatar,
  InputAdornment,
} from '@mui/material';
import {
  Dashboard as DashboardIcon,
  People as PeopleIcon,
  Store as StoreIcon,
  ShoppingCart as ShoppingCartIcon,
  AccountBalanceWallet as WalletIcon,
  Settings as SettingsIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  Block as BlockIcon,
  CheckCircle as CheckCircleIcon,
  Search as SearchIcon,
  Refresh as RefreshIcon,
} from '@mui/icons-material';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { formatCurrency } from '../utils/currency';
import { useCurrency } from '../contexts/CurrencyContext';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3000/api/v1';

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`admin-tabpanel-${index}`}
      aria-labelledby={`admin-tab-${index}`}
      {...other}
    >
      {value === index && (
        <Box sx={{ p: 3 }}>
          {children}
        </Box>
      )}
    </div>
  );
}

const COLORS = ['#f97316', '#4caf50', '#ff9800', '#f44336', '#9c27b0'];

const ComprehensiveAdminDashboard = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector(state => state.auth);
  const { currentCurrency } = useCurrency();
  
  const [currentTab, setCurrentTab] = useState(0);
  const [dashboardData, setDashboardData] = useState(null);
  const [users, setUsers] = useState([]);
  const [orders, setOrders] = useState([]);
  const [platformWallet, setPlatformWallet] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // User management states
  const [userSearch, setUserSearch] = useState('');
  const [userRole, setUserRole] = useState('');
  const [userStatus, setUserStatus] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [userDialogOpen, setUserDialogOpen] = useState(false);
  const [actionDialogOpen, setActionDialogOpen] = useState(false);
  const [actionType, setActionType] = useState('');
  const [actionReason, setActionReason] = useState('');
  
  // Order management states
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState('');
  
  // Platform config states
  const [commissionRate, setCommissionRate] = useState(8);
  const [escrowHoldPeriod, setEscrowHoldPeriod] = useState(7);

  // Redirect if not admin
  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'admin') {
      navigate('/login');
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    if (isAuthenticated && user?.role === 'admin') {
      loadDashboardData();
    }
  }, [isAuthenticated, user]);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      
      const [dashResponse, usersResponse, ordersResponse, walletResponse] = await Promise.all([
        axios.get(`${API_BASE_URL}/admin/dashboard`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/admin/users?limit=10`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/admin/orders?limit=10`, {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        axios.get(`${API_BASE_URL}/admin/platform-wallet`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);
      
      setDashboardData(dashResponse.data);
      setUsers(usersResponse.data.users);
      setOrders(ordersResponse.data.orders);
      setPlatformWallet(walletResponse.data);
      
      if (walletResponse.data.configuration) {
        setCommissionRate(walletResponse.data.configuration.commissionRate * 100);
        setEscrowHoldPeriod(walletResponse.data.configuration.escrowHoldPeriod);
      }
      
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async (search = '', role = '', status = '') => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}/admin/users`, {
        params: { search, role, status, limit: 20 },
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setUsers(response.data.users);
    } catch (err) {
      setError('Failed to load users');
    }
  };

  const loadOrders = async (search = '', status = '') => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_BASE_URL}/admin/orders`, {
        params: { search, status, limit: 20 },
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setOrders(response.data.orders);
    } catch (err) {
      setError('Failed to load orders');
    }
  };

  const handleUserAction = async (action, userId, data = {}) => {
    try {
      const token = localStorage.getItem('token');
      
      switch (action) {
        case 'edit':
          await axios.put(`${API_BASE_URL}/admin/users/${userId}`, data, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          break;
        case 'suspend':
        case 'activate':
          await axios.patch(`${API_BASE_URL}/admin/users/${userId}/toggle-status`, {
            isActive: action === 'activate',
            reason: actionReason
          }, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          break;
        case 'delete':
          await axios.delete(`${API_BASE_URL}/admin/users/${userId}`, {
            data: { reason: actionReason },
            headers: { 'Authorization': `Bearer ${token}` }
          });
          break;
      }
      
      loadUsers(userSearch, userRole, userStatus);
      setUserDialogOpen(false);
      setActionDialogOpen(false);
      setActionReason('');
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${action} user`);
    }
  };

  const handleOrderAction = async (action, orderId, data = {}) => {
    try {
      const token = localStorage.getItem('token');
      
      if (action === 'release-escrow') {
        await axios.post(`${API_BASE_URL}/admin/orders/${orderId}/release-escrow`, data, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
      } else if (action === 'refund') {
        await axios.post(`${API_BASE_URL}/admin/orders/${orderId}/refund`, data, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
      }
      
      loadOrders(orderSearch, orderStatus);
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${action} order`);
    }
  };

  const handlePlatformConfigUpdate = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.put(`${API_BASE_URL}/admin/platform-config`, {
        commissionRate: commissionRate / 100,
        escrowHoldPeriod
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      alert('Platform configuration updated successfully!');
    } catch (err) {
      setError('Failed to update platform configuration');
    }
  };

  const handleTabChange = (event, newValue) => {
    setCurrentTab(newValue);
    
    // Load data for the selected tab
    switch (newValue) {
      case 1:
        loadUsers(userSearch, userRole, userStatus);
        break;
      case 2:
        loadOrders(orderSearch, orderStatus);
        break;
    }
  };

  if (!isAuthenticated || user?.role !== 'admin') {
    return null;
  }

  if (loading && !dashboardData) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress size={60} />
        </Box>
      </Container>
    );
  }

  const summaryCards = [
    {
      title: 'Total Users',
      value: dashboardData?.summary?.totalUsers || 0,
      icon: <PeopleIcon />,
      color: '#f97316'
    },
    {
      title: 'Active Vendors',
      value: dashboardData?.summary?.activeVendors || 0,
      icon: <StoreIcon />,
      color: '#4caf50'
    },
    {
      title: 'Total Orders',
      value: dashboardData?.summary?.totalOrders || 0,
      icon: <ShoppingCartIcon />,
      color: '#ff6f00'
    },
    {
      title: 'Platform Balance',
      value: platformWallet ? formatCurrency(
        (platformWallet.balance?.ZAR || 0) + (platformWallet.escrowHeld?.ZAR || 0),
        currentCurrency
      ) : 'R0.00',
      icon: <WalletIcon />,
      color: '#9c27b0'
    }
  ];

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 3 }} onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      {/* Header */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 4 }}>
        <Typography variant="h3" sx={{ color: 'white', fontWeight: 'bold', display: 'flex', alignItems: 'center' }}>
          <DashboardIcon sx={{ mr: 2, fontSize: 40 }} />
          Admin Dashboard
        </Typography>
        
        <Button
          variant="contained"
          startIcon={<RefreshIcon />}
          onClick={loadDashboardData}
          sx={{
            backgroundColor: '#ff6f00',
            '&:hover': { backgroundColor: '#e65100' }
          }}
        >
          Refresh Data
        </Button>
      </Box>

      {/* Summary Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {summaryCards.map((card, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                      {card.title}
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                      {card.value}
                    </Typography>
                  </Box>
                  <Box sx={{ color: card.color, fontSize: 40 }}>
                    {card.icon}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Tabs */}
      <Paper sx={{ backgroundColor: '#2d3748', color: 'white' }}>
        <Tabs 
          value={currentTab} 
          onChange={handleTabChange}
          sx={{
            '& .MuiTab-root': { color: 'rgba(255,255,255,0.7)' },
            '& .MuiTab-root.Mui-selected': { color: '#ff6f00' },
            '& .MuiTabs-indicator': { backgroundColor: '#ff6f00' },
          }}
        >
          <Tab icon={<DashboardIcon />} label="Overview" />
          <Tab icon={<PeopleIcon />} label="Users" />
          <Tab icon={<ShoppingCartIcon />} label="Orders" />
          <Tab icon={<WalletIcon />} label="Platform Wallet" />
          <Tab icon={<SettingsIcon />} label="Settings" />
        </Tabs>

        {/* Overview Tab */}
        <TabPanel value={currentTab} index={0}>
          <Grid container spacing={3}>
            {/* Charts */}
            <Grid item xs={12} md={8}>
              <Typography variant="h6" sx={{ mb: 3, color: 'white' }}>User Registration Trend</Typography>
              <Box sx={{ height: 300, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 1, p: 2 }}>
                {dashboardData?.charts?.userRegistrations?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={dashboardData.charts.userRegistrations}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                      <XAxis 
                        dataKey="_id.month" 
                        stroke="rgba(255,255,255,0.7)"
                        tickFormatter={(value) => `Month ${value}`}
                      />
                      <YAxis stroke="rgba(255,255,255,0.7)" />
                      <Tooltip 
                        contentStyle={{ backgroundColor: '#2d3748', border: '1px solid #f97316' }}
                        labelStyle={{ color: 'white' }}
                      />
                      <Line type="monotone" dataKey="count" stroke="#ff6f00" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                ) : (
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                    <Typography sx={{ color: 'rgba(255,255,255,0.5)' }}>No registration data available</Typography>
                  </Box>
                )}
              </Box>
            </Grid>
            
            {/* User Role Distribution */}
            <Grid item xs={12} md={4}>
              <Typography variant="h6" sx={{ mb: 3, color: 'white' }}>User Distribution</Typography>
              <Box sx={{ height: 300, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 1, p: 2 }}>
                {dashboardData?.charts?.userRoleDistribution?.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={dashboardData.charts.userRoleDistribution}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="count"
                        nameKey="_id"
                      >
                        {dashboardData.charts.userRoleDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#2d3748', border: '1px solid #f97316' }} />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
                    <Typography sx={{ color: 'rgba(255,255,255,0.5)' }}>No user data available</Typography>
                  </Box>
                )}
              </Box>
            </Grid>
          </Grid>
          
          {/* Recent Activity */}
          <Box sx={{ mt: 4 }}>
            <Typography variant="h6" sx={{ mb: 3, color: 'white' }}>Recent Orders</Typography>
            <TableContainer component={Paper} sx={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Order ID</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>User</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Amount</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Status</TableCell>
                    <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Date</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {dashboardData?.recentActivity?.recentOrders?.map((order) => (
                    <TableRow key={order._id}>
                      <TableCell sx={{ color: 'white' }}>{order._id?.slice(-6)}</TableCell>
                      <TableCell sx={{ color: 'white' }}>{order.user?.name || 'Unknown'}</TableCell>
                      <TableCell sx={{ color: 'white' }}>{formatCurrency(order.totalAmount, currentCurrency)}</TableCell>
                      <TableCell>
                        <Chip 
                          label={order.status}
                          sx={{
                            backgroundColor: order.status === 'completed' ? '#4caf50' : 
                                           order.status === 'pending' ? '#ff9800' : '#f44336',
                            color: 'white',
                            fontSize: '0.75rem'
                          }}
                        />
                      </TableCell>
                      <TableCell sx={{ color: 'white' }}>
                        {new Date(order.createdAt).toLocaleDateString()}
                      </TableCell>
                    </TableRow>
                  )) || []}
                </TableBody>
              </Table>
            </TableContainer>
          </Box>
        </TabPanel>

        {/* Users Tab */}
        <TabPanel value={currentTab} index={1}>
          <Box sx={{ mb: 3 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={6} md={3}>
                <TextField
                  fullWidth
                  placeholder="Search users..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && loadUsers(userSearch, userRole, userStatus)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ color: 'white' }} />
                      </InputAdornment>
                    ),
                    style: { color: 'white' }
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                      '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                    },
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth>
                  <InputLabel sx={{ color: 'rgba(255,255,255,0.7)' }}>Role</InputLabel>
                  <Select
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value)}
                    sx={{
                      color: 'white',
                      '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.5)' },
                      '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#ff6f00' },
                    }}
                  >
                    <MenuItem value="">All Roles</MenuItem>
                    <MenuItem value="user">User</MenuItem>
                    <MenuItem value="vendor">Vendor</MenuItem>
                    <MenuItem value="admin">Admin</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={2}>
                <FormControl fullWidth>
                  <InputLabel sx={{ color: 'rgba(255,255,255,0.7)' }}>Status</InputLabel>
                  <Select
                    value={userStatus}
                    onChange={(e) => setUserStatus(e.target.value)}
                    sx={{
                      color: 'white',
                      '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.5)' },
                      '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#ff6f00' },
                    }}
                  >
                    <MenuItem value="">All Status</MenuItem>
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="inactive">Inactive</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={2}>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={() => loadUsers(userSearch, userRole, userStatus)}
                  sx={{
                    backgroundColor: '#ff6f00',
                    '&:hover': { backgroundColor: '#e65100' }
                  }}
                >
                  Search
                </Button>
              </Grid>
            </Grid>
          </Box>

          <TableContainer component={Paper} sx={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>User</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Email</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Role</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Status</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Joined</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user._id}>
                    <TableCell sx={{ color: 'white' }}>
                      <Box sx={{ display: 'flex', alignItems: 'center' }}>
                        <Avatar sx={{ mr: 2, backgroundColor: '#ff6f00' }}>
                          {user.name?.charAt(0)}
                        </Avatar>
                        {user.name}
                      </Box>
                    </TableCell>
                    <TableCell sx={{ color: 'white' }}>{user.email}</TableCell>
                    <TableCell>
                      <Chip 
                        label={user.role}
                        sx={{
                          backgroundColor: user.role === 'admin' ? '#f44336' : 
                                         user.role === 'vendor' ? '#ff6f00' : '#718096',
                          color: 'white',
                          fontSize: '0.75rem'
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <Chip 
                        label={user.isActive ? 'Active' : 'Inactive'}
                        sx={{
                          backgroundColor: user.isActive ? '#4caf50' : '#f44336',
                          color: 'white',
                          fontSize: '0.75rem'
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ color: 'white' }}>
                      {new Date(user.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <IconButton 
                        onClick={() => {
                          setSelectedUser(user);
                          setUserDialogOpen(true);
                        }}
                        sx={{ color: '#ff6f00' }}
                      >
                        <EditIcon />
                      </IconButton>
                      <IconButton 
                        onClick={() => {
                          setSelectedUser(user);
                          setActionType(user.isActive ? 'suspend' : 'activate');
                          setActionDialogOpen(true);
                        }}
                        sx={{ color: user.isActive ? '#f44336' : '#4caf50' }}
                      >
                        {user.isActive ? <BlockIcon /> : <CheckCircleIcon />}
                      </IconButton>
                      <IconButton 
                        onClick={() => {
                          setSelectedUser(user);
                          setActionType('delete');
                          setActionDialogOpen(true);
                        }}
                        sx={{ color: '#f44336' }}
                      >
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </TabPanel>

        {/* Orders Tab */}
        <TabPanel value={currentTab} index={2}>
          <Box sx={{ mb: 3 }}>
            <Grid container spacing={2} alignItems="center">
              <Grid item xs={12} sm={6} md={4}>
                <TextField
                  fullWidth
                  placeholder="Search orders..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && loadOrders(orderSearch, orderStatus)}
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchIcon sx={{ color: 'white' }} />
                      </InputAdornment>
                    ),
                    style: { color: 'white' }
                  }}
                  sx={{
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                      '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                    },
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6} md={3}>
                <FormControl fullWidth>
                  <InputLabel sx={{ color: 'rgba(255,255,255,0.7)' }}>Status</InputLabel>
                  <Select
                    value={orderStatus}
                    onChange={(e) => setOrderStatus(e.target.value)}
                    sx={{
                      color: 'white',
                      '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.5)' },
                      '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#ff6f00' },
                    }}
                  >
                    <MenuItem value="">All Status</MenuItem>
                    <MenuItem value="pending">Pending</MenuItem>
                    <MenuItem value="confirmed">Confirmed</MenuItem>
                    <MenuItem value="shipped">Shipped</MenuItem>
                    <MenuItem value="delivered">Delivered</MenuItem>
                    <MenuItem value="completed">Completed</MenuItem>
                    <MenuItem value="cancelled">Cancelled</MenuItem>
                    <MenuItem value="refunded">Refunded</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12} sm={6} md={2}>
                <Button
                  fullWidth
                  variant="contained"
                  onClick={() => loadOrders(orderSearch, orderStatus)}
                  sx={{
                    backgroundColor: '#ff6f00',
                    '&:hover': { backgroundColor: '#e65100' }
                  }}
                >
                  Search
                </Button>
              </Grid>
            </Grid>
          </Box>

          <TableContainer component={Paper} sx={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Order ID</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>User</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Amount</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Status</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Date</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {orders.map((order) => (
                  <TableRow key={order._id}>
                    <TableCell sx={{ color: 'white' }}>{order._id?.slice(-6)}</TableCell>
                    <TableCell sx={{ color: 'white' }}>{order.user?.name || 'Unknown'}</TableCell>
                    <TableCell sx={{ color: 'white' }}>{formatCurrency(order.totalAmount, currentCurrency)}</TableCell>
                    <TableCell>
                      <Chip 
                        label={order.status}
                        sx={{
                          backgroundColor: order.status === 'completed' ? '#4caf50' : 
                                         order.status === 'pending' ? '#ff9800' : 
                                         order.status === 'refunded' ? '#f44336' : '#718096',
                          color: 'white',
                          fontSize: '0.75rem'
                        }}
                      />
                    </TableCell>
                    <TableCell sx={{ color: 'white' }}>
                      {new Date(order.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {order.status === 'pending' && (
                        <>
                          <Button
                            size="small"
                            variant="contained"
                            sx={{ mr: 1, backgroundColor: '#4caf50', '&:hover': { backgroundColor: '#388e3c' } }}
                            onClick={() => handleOrderAction('release-escrow', order._id, { reason: 'Admin approval' })}
                          >
                            Release
                          </Button>
                          <Button
                            size="small"
                            variant="contained"
                            sx={{ backgroundColor: '#f44336', '&:hover': { backgroundColor: '#d32f2f' } }}
                            onClick={() => handleOrderAction('refund', order._id, { reason: 'Admin refund' })}
                          >
                            Refund
                          </Button>
                        </>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </TabPanel>

        {/* Platform Wallet Tab */}
        <TabPanel value={currentTab} index={3}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Typography variant="h6" sx={{ mb: 3, color: 'white' }}>Wallet Balance</Typography>
              <Card sx={{ backgroundColor: 'rgba(255,255,255,0.05)', mb: 3 }}>
                <CardContent>
                  <Grid container spacing={2}>
                    <Grid item xs={4}>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>Available</Typography>
                      <Typography variant="h5" sx={{ color: '#4caf50', fontWeight: 'bold' }}>
                        {formatCurrency(platformWallet?.balance?.ZAR || 0, currentCurrency)}
                      </Typography>
                    </Grid>
                    <Grid item xs={4}>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>Escrow Held</Typography>
                      <Typography variant="h5" sx={{ color: '#ff9800', fontWeight: 'bold' }}>
                        {formatCurrency(platformWallet?.escrowHeld?.ZAR || 0, currentCurrency)}
                      </Typography>
                    </Grid>
                    <Grid item xs={4}>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>Total Commission</Typography>
                      <Typography variant="h5" sx={{ color: '#ff6f00', fontWeight: 'bold' }}>
                        {formatCurrency(platformWallet?.totalCommissions?.ZAR || 0, currentCurrency)}
                      </Typography>
                    </Grid>
                  </Grid>
                </CardContent>
              </Card>
            </Grid>
            <Grid item xs={12} md={6}>
              <Typography variant="h6" sx={{ mb: 3, color: 'white' }}>Recent Transactions</Typography>
              <Box sx={{ maxHeight: 400, overflow: 'auto' }}>
                {platformWallet?.recentTransactions?.slice(0, 10).map((transaction, index) => (
                  <Card key={index} sx={{ backgroundColor: 'rgba(255,255,255,0.05)', mb: 1 }}>
                    <CardContent sx={{ p: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <Box>
                          <Typography variant="body2" sx={{ color: 'white' }}>
                            {transaction.description}
                          </Typography>
                          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                            {new Date(transaction.createdAt).toLocaleString()}
                          </Typography>
                        </Box>
                        <Typography 
                          variant="body1" 
                          sx={{ 
                            color: transaction.amount > 0 ? '#4caf50' : '#f44336',
                            fontWeight: 'bold'
                          }}
                        >
                          {transaction.amount > 0 ? '+' : ''}{formatCurrency(transaction.amount, currentCurrency)}
                        </Typography>
                      </Box>
                    </CardContent>
                  </Card>
                )) || []}
              </Box>
            </Grid>
          </Grid>
        </TabPanel>

        {/* Settings Tab */}
        <TabPanel value={currentTab} index={4}>
          <Typography variant="h6" sx={{ mb: 3, color: 'white' }}>Platform Configuration</Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} md={6}>
              <Card sx={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>
                <CardContent>
                  <TextField
                    fullWidth
                    label="Commission Rate (%)"
                    type="number"
                    value={commissionRate}
                    onChange={(e) => setCommissionRate(Number(e.target.value))}
                    sx={{
                      mb: 3,
                      '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                      '& .MuiOutlinedInput-root': {
                        color: 'white',
                        '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                        '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                        '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                      },
                    }}
                  />
                  <TextField
                    fullWidth
                    label="Escrow Hold Period (days)"
                    type="number"
                    value={escrowHoldPeriod}
                    onChange={(e) => setEscrowHoldPeriod(Number(e.target.value))}
                    sx={{
                      mb: 3,
                      '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                      '& .MuiOutlinedInput-root': {
                        color: 'white',
                        '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                        '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                        '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                      },
                    }}
                  />
                  <Button
                    variant="contained"
                    onClick={handlePlatformConfigUpdate}
                    sx={{
                      backgroundColor: '#ff6f00',
                      '&:hover': { backgroundColor: '#e65100' }
                    }}
                  >
                    Update Configuration
                  </Button>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>
      </Paper>

      {/* User Edit Dialog */}
      <Dialog open={userDialogOpen} onClose={() => setUserDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ backgroundColor: '#2d3748', color: 'white' }}>
          Edit User: {selectedUser?.name}
        </DialogTitle>
        <DialogContent sx={{ backgroundColor: '#2d3748', color: 'white' }}>
          {selectedUser && (
            <Box sx={{ mt: 2 }}>
              <TextField
                fullWidth
                label="Name"
                defaultValue={selectedUser.name}
                sx={{
                  mb: 2,
                  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                  '& .MuiOutlinedInput-root': {
                    color: 'white',
                    '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                    '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                  },
                }}
                onChange={(e) => setSelectedUser({...selectedUser, name: e.target.value})}
              />
              <TextField
                fullWidth
                label="Email"
                defaultValue={selectedUser.email}
                sx={{
                  mb: 2,
                  '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                  '& .MuiOutlinedInput-root': {
                    color: 'white',
                    '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                    '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                    '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                  },
                }}
                onChange={(e) => setSelectedUser({...selectedUser, email: e.target.value})}
              />
              <FormControl fullWidth>
                <InputLabel sx={{ color: 'rgba(255,255,255,0.7)' }}>Role</InputLabel>
                <Select
                  value={selectedUser.role}
                  onChange={(e) => setSelectedUser({...selectedUser, role: e.target.value})}
                  sx={{
                    color: 'white',
                    '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.3)' },
                    '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.5)' },
                    '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#ff6f00' },
                  }}
                >
                  <MenuItem value="user">User</MenuItem>
                  <MenuItem value="vendor">Vendor</MenuItem>
                  <MenuItem value="admin">Admin</MenuItem>
                </Select>
              </FormControl>
            </Box>
          )}
        </DialogContent>
        <DialogActions sx={{ backgroundColor: '#2d3748' }}>
          <Button onClick={() => setUserDialogOpen(false)} sx={{ color: 'white' }}>
            Cancel
          </Button>
          <Button 
            onClick={() => handleUserAction('edit', selectedUser._id, selectedUser)} 
            variant="contained"
            sx={{ backgroundColor: '#ff6f00', '&:hover': { backgroundColor: '#e65100' } }}
          >
            Save Changes
          </Button>
        </DialogActions>
      </Dialog>

      {/* Action Confirmation Dialog */}
      <Dialog open={actionDialogOpen} onClose={() => setActionDialogOpen(false)}>
        <DialogTitle sx={{ backgroundColor: '#2d3748', color: 'white' }}>
          Confirm {actionType === 'suspend' ? 'Suspension' : actionType === 'activate' ? 'Activation' : 'Deletion'}
        </DialogTitle>
        <DialogContent sx={{ backgroundColor: '#2d3748', color: 'white' }}>
          <Typography sx={{ mb: 2 }}>
            Are you sure you want to {actionType} user {selectedUser?.name}?
          </Typography>
          <TextField
            fullWidth
            label="Reason (optional)"
            multiline
            rows={3}
            value={actionReason}
            onChange={(e) => setActionReason(e.target.value)}
            sx={{
              '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
              '& .MuiOutlinedInput-root': {
                color: 'white',
                '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
              },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ backgroundColor: '#2d3748' }}>
          <Button onClick={() => setActionDialogOpen(false)} sx={{ color: 'white' }}>
            Cancel
          </Button>
          <Button 
            onClick={() => handleUserAction(actionType, selectedUser._id)}
            variant="contained"
            sx={{ 
              backgroundColor: actionType === 'delete' ? '#f44336' : '#ff6f00',
              '&:hover': { 
                backgroundColor: actionType === 'delete' ? '#d32f2f' : '#e65100'
              }
            }}
          >
            Confirm {actionType}
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default ComprehensiveAdminDashboard;
