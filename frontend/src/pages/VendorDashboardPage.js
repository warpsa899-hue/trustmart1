import React, { useState, useEffect, useCallback } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  Button,
  Tabs,
  Tab,
  Alert,
  CircularProgress,
  Avatar,
  Chip,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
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
} from '@mui/material';
import {
  Store as StoreIcon,
  Dashboard as DashboardIcon,
  Inventory as InventoryIcon,
  Add as AddIcon,
  Edit as EditIcon,
  Delete as DeleteIcon,
  TrendingUp as TrendingUpIcon,
  AttachMoney as MoneyIcon,
  ShoppingCart as CartIcon,
  AccountBalanceWallet as WalletIcon,
  Payment as PaymentIcon,
  History as HistoryIcon,
  Settings as SettingsIcon,
} from '@mui/icons-material';
import { useForm } from 'react-hook-form';
import { formatCurrency } from '../utils/currency';
import { useCurrency } from '../contexts/CurrencyContext';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000/api/v1';

function TabPanel({ children, value, index, ...other }) {
  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`vendor-tabpanel-${index}`}
      aria-labelledby={`vendor-tab-${index}`}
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

const VendorDashboardPage = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated } = useSelector(state => state.auth);
  const { currentCurrency } = useCurrency();
  
  const [currentTab, setCurrentTab] = useState(0);
  const [vendor, setVendor] = useState(null);
  const [products, setProducts] = useState([]);
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [vendorDialogOpen, setVendorDialogOpen] = useState(false);
  const [payoutDialogOpen, setPayoutDialogOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [stripeAccount, setStripeAccount] = useState(null);

  const { register, handleSubmit, formState: { errors }, reset, setValue } = useForm();
  const { register: registerVendor, handleSubmit: handleVendorSubmit, formState: { errors: vendorErrors }, reset: resetVendor, setValue: setVendorValue } = useForm();

  const fetchVendorData = useCallback(async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem('token');
      
      // Try to get vendor data first
      try {
        const vendorResponse = await axios.get(`${API_BASE_URL}/vendors`, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        
        console.log('Debug - User ID:', user.id);
        console.log('Debug - Vendors:', vendorResponse.data.vendors);
        
        // Find vendor owned by current user (handle both string and object ID formats)
        const userVendor = vendorResponse.data.vendors?.find(v => {
          console.log('Debug - Checking vendor:', v.name, 'ownerId:', v.ownerId, 'vs user.id:', user.id);
          const ownerId = v.ownerId?.toString();
          const userId = user.id?.toString();
          const match = ownerId === userId;
          console.log('Debug - String comparison:', ownerId, '===', userId, '=', match);
          return match;
        });
        if (userVendor) {
          console.log('Debug - Found user vendor:', userVendor);
          setVendor(userVendor);
          
          // Fetch vendor's products
          console.log('Debug - Fetching products for vendor:', userVendor._id);
          const productsResponse = await axios.get(`${API_BASE_URL}/vendors/${userVendor._id}/products`, {
            headers: { 'Authorization': `Bearer ${token}` }
          });
          console.log('Debug - Products response:', productsResponse.data);
          setProducts(productsResponse.data.products || []);
          
          // Fetch vendor wallet data
          try {
            const walletResponse = await axios.get(`${API_BASE_URL}/vendor-wallet/my-wallet`, {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            setWallet(walletResponse.data.wallet);
          } catch (walletErr) {
            console.log('No wallet found or error fetching wallet:', walletErr.message);
          }
          
          // Fetch Stripe account status
          try {
            const stripeResponse = await axios.get(`${API_BASE_URL}/vendor-wallet/stripe/account-status`, {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            setStripeAccount(stripeResponse.data);
          } catch (stripeErr) {
            console.log('Error fetching Stripe status:', stripeErr.message);
          }
        } else {
          console.log('Debug - No vendor found for user ID:', user.id);
          console.log('Debug - Available vendor owners:', vendorResponse.data.vendors?.map(v => ({ name: v.name, ownerId: v.ownerId })));
        }
      } catch (vendorErr) {
        console.log('No vendor found for user', vendorErr);
      }
      
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load vendor data');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (isAuthenticated && user) {
      fetchVendorData();
    }
  }, [isAuthenticated, user, fetchVendorData]);

  // Redirect if not authenticated
  if (!isAuthenticated) {
    navigate('/login');
    return null;
  }

  const handleTabChange = (event, newValue) => {
    setCurrentTab(newValue);
  };

  const handleCreateVendor = async (data) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.post(`${API_BASE_URL}/vendors`, data, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      setVendor(response.data.vendor);
      setVendorDialogOpen(false);
      resetVendor();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create vendor account');
    }
  };

  const handleCreateProduct = async (data) => {
    try {
      const token = localStorage.getItem('token');
      const productData = {
        ...data,
        price: parseFloat(data.price),
        stock: parseInt(data.stock),
        vendor: vendor._id,
      };

      if (editingProduct) {
        await axios.put(`${API_BASE_URL}/vendors/${vendor._id}/products/${editingProduct._id}`, productData, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
      } else {
        await axios.post(`${API_BASE_URL}/vendors/${vendor._id}/products`, productData, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
      }
      
      setProductDialogOpen(false);
      reset();
      setEditingProduct(null);
      fetchVendorData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save product');
    }
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    
    try {
      const token = localStorage.getItem('token');
      await axios.delete(`${API_BASE_URL}/vendors/${vendor._id}/products/${productId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      fetchVendorData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete product');
    }
  };

  const openProductDialog = (product = null) => {
    setEditingProduct(product);
    if (product) {
      setValue('name', product.name);
      setValue('description', product.description);
      setValue('price', product.price);
      setValue('stock', product.stock);
      setValue('category', product.category);
      setValue('images', product.images?.join(', ') || '');
    } else {
      reset();
    }
    setProductDialogOpen(true);
  };

  const openVendorDialog = () => {
    if (vendor) {
      setVendorValue('name', vendor.name);
      setVendorValue('description', vendor.description);
      setVendorValue('contactEmail', vendor.contactEmail);
      setVendorValue('contactPhone', vendor.contactPhone);
    }
    setVendorDialogOpen(true);
  };

  const handleRequestPayout = async () => {
    try {
      const token = localStorage.getItem('token');
      await axios.post(`${API_BASE_URL}/vendor-wallet/payout/request`, {
        amount: parseFloat(payoutAmount),
        currency: 'ZAR'
      }, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      setPayoutDialogOpen(false);
      setPayoutAmount('');
      fetchVendorData(); // Refresh wallet data
      alert('Payout requested successfully! Funds will be transferred within 2-3 business days.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to request payout');
    }
  };

  const handleStripeOnboarding = () => {
    if (stripeAccount?.onboardingLink) {
      window.open(stripeAccount.onboardingLink, '_blank');
    }
  };

  if (isLoading) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 8 }}>
          <CircularProgress size={60} />
        </Box>
      </Container>
    );
  }

  if (!vendor) {
    return (
      <Container maxWidth="md" sx={{ py: 8 }}>
        <Paper sx={{ p: 4, textAlign: 'center', backgroundColor: '#1a237e', color: 'white' }}>
          <StoreIcon sx={{ fontSize: 120, color: 'rgba(255,255,255,0.3)', mb: 3 }} />
          <Typography variant="h4" sx={{ mb: 2, fontWeight: 'bold' }}>
            Create Your Vendor Account
          </Typography>
          <Typography variant="body1" sx={{ mb: 4, color: 'rgba(255,255,255,0.8)' }}>
            You need to create a vendor account to start selling products on TrustMart.
          </Typography>
          <Button
            variant="contained"
            size="large"
            startIcon={<StoreIcon />}
            onClick={openVendorDialog}
            sx={{
              backgroundColor: '#ff6f00',
              '&:hover': { backgroundColor: '#e65100' },
              py: 1.5,
              px: 4,
            }}
          >
            Create Vendor Account
          </Button>
        </Paper>

        {/* Create Vendor Dialog */}
        <Dialog open={vendorDialogOpen} onClose={() => setVendorDialogOpen(false)} maxWidth="md" fullWidth>
          <DialogTitle sx={{ backgroundColor: '#1a237e', color: 'white' }}>
            Create Vendor Account
          </DialogTitle>
          <DialogContent sx={{ backgroundColor: '#1a237e', color: 'white' }}>
            <Box component="form" onSubmit={handleVendorSubmit(handleCreateVendor)} sx={{ mt: 2 }}>
              <Grid container spacing={2}>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Business Name"
                    required
                    {...registerVendor('name', { required: 'Business name is required' })}
                    error={!!vendorErrors.name}
                    helperText={vendorErrors.name?.message}
                    InputProps={{ style: { color: 'white' } }}
                    sx={{
                      '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                      '& .MuiOutlinedInput-root': {
                        '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                        '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                        '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                      },
                    }}
                  />
                </Grid>
                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    label="Description"
                    multiline
                    rows={3}
                    required
                    {...registerVendor('description', { required: 'Description is required' })}
                    error={!!vendorErrors.description}
                    helperText={vendorErrors.description?.message}
                    InputProps={{ style: { color: 'white' } }}
                    sx={{
                      '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                      '& .MuiOutlinedInput-root': {
                        '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                        '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                        '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                      },
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Contact Email"
                    type="email"
                    required
                    defaultValue={user.email}
                    {...registerVendor('contactEmail', { required: 'Email is required' })}
                    error={!!vendorErrors.contactEmail}
                    helperText={vendorErrors.contactEmail?.message}
                    InputProps={{ style: { color: 'white' } }}
                    sx={{
                      '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                      '& .MuiOutlinedInput-root': {
                        '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                        '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                        '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                      },
                    }}
                  />
                </Grid>
                <Grid item xs={12} sm={6}>
                  <TextField
                    fullWidth
                    label="Contact Phone"
                    required
                    {...registerVendor('contactPhone', { required: 'Phone is required' })}
                    error={!!vendorErrors.contactPhone}
                    helperText={vendorErrors.contactPhone?.message}
                    InputProps={{ style: { color: 'white' } }}
                    sx={{
                      '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                      '& .MuiOutlinedInput-root': {
                        '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                        '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                        '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                      },
                    }}
                  />
                </Grid>
              </Grid>
            </Box>
          </DialogContent>
          <DialogActions sx={{ backgroundColor: '#1a237e' }}>
            <Button onClick={() => setVendorDialogOpen(false)} sx={{ color: 'white' }}>
              Cancel
            </Button>
            <Button onClick={handleVendorSubmit(handleCreateVendor)} variant="contained" 
              sx={{ backgroundColor: '#ff6f00', '&:hover': { backgroundColor: '#e65100' } }}>
              Create Account
            </Button>
          </DialogActions>
        </Dialog>
      </Container>
    );
  }

  const stats = [
    { title: 'Total Products', value: products.length, icon: <InventoryIcon />, color: '#2196f3' },
    { title: 'Active Products', value: products.filter(p => p.stock > 0).length, icon: <TrendingUpIcon />, color: '#4caf50' },
    { title: 'Available Balance', value: wallet ? formatCurrency(wallet.availableBalance?.ZAR || 0, currentCurrency) : formatCurrency(0, currentCurrency), icon: <WalletIcon />, color: '#4caf50' },
    { title: 'Pending Balance', value: wallet ? formatCurrency(wallet.pendingBalance?.ZAR || 0, currentCurrency) : formatCurrency(0, currentCurrency), icon: <MoneyIcon />, color: '#ff9800' },
  ];

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {/* Header */}
      <Box sx={{ mb: 4 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center' }}>
            <Avatar sx={{ width: 60, height: 60, backgroundColor: '#ff6f00', mr: 2 }}>
              <StoreIcon sx={{ fontSize: 30 }} />
            </Avatar>
            <Box>
              <Typography variant="h4" sx={{ color: 'white', fontWeight: 'bold' }}>
                {vendor.name}
              </Typography>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                Vendor Dashboard
              </Typography>
            </Box>
          </Box>
          <Chip 
            label={vendor.status || 'Active'} 
            sx={{ 
              backgroundColor: '#4caf50', 
              color: 'white',
              fontWeight: 'bold'
            }} 
          />
        </Box>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {stats.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card sx={{ backgroundColor: '#1a237e', color: 'white' }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box>
                    <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                      {stat.title}
                    </Typography>
                    <Typography variant="h4" sx={{ fontWeight: 'bold' }}>
                      {stat.value}
                    </Typography>
                  </Box>
                  <Box sx={{ color: stat.color, fontSize: 40 }}>
                    {stat.icon}
                  </Box>
                </Box>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Tabs */}
      <Paper sx={{ backgroundColor: '#1a237e', color: 'white' }}>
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
          <Tab icon={<InventoryIcon />} label="Products" />
          <Tab icon={<WalletIcon />} label="Wallet" />
          <Tab icon={<StoreIcon />} label="Store Settings" />
        </Tabs>

        <TabPanel value={currentTab} index={0}>
          <Typography variant="h6" sx={{ mb: 3 }}>Vendor Overview</Typography>
          <Grid container spacing={3}>
            <Grid item xs={12} md={8}>
              <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                {vendor.description}
              </Typography>
            </Grid>
            <Grid item xs={12} md={4}>
              <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 'bold' }}>Contact Information</Typography>
              <Typography variant="body2" sx={{ mb: 1 }}>Email: {vendor.contactEmail}</Typography>
              <Typography variant="body2">Phone: {vendor.contactPhone}</Typography>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={currentTab} index={1}>
          <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
            <Typography variant="h6">Products ({products.length})</Typography>
            <Button
              variant="contained"
              startIcon={<AddIcon />}
              onClick={() => openProductDialog()}
              sx={{
                backgroundColor: '#ff6f00',
                '&:hover': { backgroundColor: '#e65100' }
              }}
            >
              Add Product
            </Button>
          </Box>

          <TableContainer component={Paper} sx={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Name</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Category</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Price</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Stock</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Status</TableCell>
                  <TableCell sx={{ color: 'white', fontWeight: 'bold' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {products.map((product) => (
                  <TableRow key={product._id}>
                    <TableCell sx={{ color: 'white' }}>{product.name}</TableCell>
                    <TableCell sx={{ color: 'white' }}>{product.category}</TableCell>
                    <TableCell sx={{ color: 'white' }}>{formatCurrency(product.price, currentCurrency)}</TableCell>
                    <TableCell sx={{ color: 'white' }}>{product.stock}</TableCell>
                    <TableCell>
                      <Chip 
                        label={product.stock > 0 ? 'In Stock' : 'Out of Stock'}
                        sx={{
                          backgroundColor: product.stock > 0 ? '#4caf50' : '#f44336',
                          color: 'white',
                          fontSize: '0.75rem'
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <IconButton onClick={() => openProductDialog(product)} sx={{ color: '#ff6f00' }}>
                        <EditIcon />
                      </IconButton>
                      <IconButton onClick={() => handleDeleteProduct(product._id)} sx={{ color: '#f44336' }}>
                        <DeleteIcon />
                      </IconButton>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>

          {products.length === 0 && (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <InventoryIcon sx={{ fontSize: 120, color: 'rgba(255,255,255,0.3)', mb: 3 }} />
              <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.7)', mb: 2 }}>
                No products yet
              </Typography>
              <Button
                variant="contained"
                startIcon={<AddIcon />}
                onClick={() => openProductDialog()}
                sx={{
                  backgroundColor: '#ff6f00',
                  '&:hover': { backgroundColor: '#e65100' }
                }}
              >
                Add Your First Product
              </Button>
            </Box>
          )}
        </TabPanel>

        <TabPanel value={currentTab} index={2}>
          <Typography variant="h6" sx={{ mb: 3, color: 'white' }}>Wallet & Finances</Typography>
          
          {/* Wallet Balance Cards */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} md={4}>
              <Card sx={{ backgroundColor: 'rgba(76, 175, 80, 0.1)', border: '1px solid #4caf50' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                        Available Balance
                      </Typography>
                      <Typography variant="h4" sx={{ color: '#4caf50', fontWeight: 'bold' }}>
                        {wallet ? formatCurrency(wallet.availableBalance?.ZAR || 0, currentCurrency) : formatCurrency(0, currentCurrency)}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                        Ready for payout
                      </Typography>
                    </Box>
                    <WalletIcon sx={{ fontSize: 50, color: '#4caf50' }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Card sx={{ backgroundColor: 'rgba(255, 152, 0, 0.1)', border: '1px solid #ff9800' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                        Pending Balance
                      </Typography>
                      <Typography variant="h4" sx={{ color: '#ff9800', fontWeight: 'bold' }}>
                        {wallet ? formatCurrency(wallet.pendingBalance?.ZAR || 0, currentCurrency) : formatCurrency(0, currentCurrency)}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                        In escrow
                      </Typography>
                    </Box>
                    <HistoryIcon sx={{ fontSize: 50, color: '#ff9800' }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={4}>
              <Card sx={{ backgroundColor: 'rgba(255, 111, 0, 0.1)', border: '1px solid #ff6f00' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', mb: 1 }}>
                        Total Earnings
                      </Typography>
                      <Typography variant="h4" sx={{ color: '#ff6f00', fontWeight: 'bold' }}>
                        {wallet ? formatCurrency(wallet.totalEarnings?.ZAR || 0, currentCurrency) : formatCurrency(0, currentCurrency)}
                      </Typography>
                      <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                        All time
                      </Typography>
                    </Box>
                    <TrendingUpIcon sx={{ fontSize: 50, color: '#ff6f00' }} />
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
          
          {/* Payout Section */}
          <Grid container spacing={3} sx={{ mb: 4 }}>
            <Grid item xs={12} md={6}>
              <Card sx={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 3, color: 'white' }}>Request Payout</Typography>
                  
                  {stripeAccount?.needsOnboarding ? (
                    <Box sx={{ textAlign: 'center', py: 3 }}>
                      <PaymentIcon sx={{ fontSize: 60, color: 'rgba(255,255,255,0.3)', mb: 2 }} />
                      <Typography variant="body1" sx={{ mb: 2, color: 'white' }}>
                        Connect your bank account to receive payouts
                      </Typography>
                      <Button
                        variant="contained"
                        onClick={handleStripeOnboarding}
                        sx={{
                          backgroundColor: '#ff6f00',
                          '&:hover': { backgroundColor: '#e65100' }
                        }}
                      >
                        Setup Bank Account
                      </Button>
                    </Box>
                  ) : (
                    <Box>
                      <Typography variant="body2" sx={{ mb: 2, color: 'rgba(255,255,255,0.8)' }}>
                        Available for payout: {wallet ? formatCurrency(wallet.availableBalance?.ZAR || 0, currentCurrency) : formatCurrency(0, currentCurrency)}
                      </Typography>
                      
                      <TextField
                        fullWidth
                        label="Payout Amount"
                        type="number"
                        value={payoutAmount}
                        onChange={(e) => setPayoutAmount(e.target.value)}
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
                      />
                      
                      <Button
                        fullWidth
                        variant="contained"
                        disabled={!payoutAmount || parseFloat(payoutAmount) <= 0 || parseFloat(payoutAmount) > (wallet?.availableBalance?.ZAR || 0)}
                        onClick={() => setPayoutDialogOpen(true)}
                        sx={{
                          backgroundColor: '#ff6f00',
                          '&:hover': { backgroundColor: '#e65100' }
                        }}
                      >
                        Request Payout
                      </Button>
                      
                      <Typography variant="caption" sx={{ display: 'block', mt: 1, color: 'rgba(255,255,255,0.5)' }}>
                        Minimum payout: {formatCurrency(wallet?.payoutSettings?.minimumPayout || 100, currentCurrency)}
                      </Typography>
                    </Box>
                  )}
                </CardContent>
              </Card>
            </Grid>
            
            <Grid item xs={12} md={6}>
              <Card sx={{ backgroundColor: 'rgba(255,255,255,0.05)' }}>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 3, color: 'white' }}>Recent Transactions</Typography>
                  
                  <Box sx={{ maxHeight: 300, overflow: 'auto' }}>
                    {wallet?.recentTransactions?.length > 0 ? (
                      wallet.recentTransactions.slice(0, 5).map((transaction, index) => (
                        <Box key={index} sx={{ 
                          display: 'flex', 
                          justifyContent: 'space-between', 
                          alignItems: 'center',
                          p: 2,
                          mb: 1,
                          backgroundColor: 'rgba(255,255,255,0.02)',
                          borderRadius: 1
                        }}>
                          <Box>
                            <Typography variant="body2" sx={{ color: 'white', fontWeight: 'bold' }}>
                              {transaction.type.charAt(0).toUpperCase() + transaction.type.slice(1)}
                            </Typography>
                            <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                              {transaction.description}
                            </Typography>
                            <Typography variant="caption" sx={{ display: 'block', color: 'rgba(255,255,255,0.5)' }}>
                              {new Date(transaction.createdAt).toLocaleString()}
                            </Typography>
                          </Box>
                          <Box sx={{ textAlign: 'right' }}>
                            <Typography variant="body1" sx={{ 
                              color: transaction.amount >= 0 ? '#4caf50' : '#f44336',
                              fontWeight: 'bold'
                            }}>
                              {transaction.amount >= 0 ? '+' : ''}{formatCurrency(transaction.amount, currentCurrency)}
                            </Typography>
                            <Chip 
                              label={transaction.status}
                              size="small"
                              sx={{
                                backgroundColor: transaction.status === 'completed' ? '#4caf50' : 
                                               transaction.status === 'pending' ? '#ff9800' : '#f44336',
                                color: 'white',
                                fontSize: '0.7rem'
                              }}
                            />
                          </Box>
                        </Box>
                      ))
                    ) : (
                      <Box sx={{ textAlign: 'center', py: 4 }}>
                        <HistoryIcon sx={{ fontSize: 60, color: 'rgba(255,255,255,0.3)', mb: 2 }} />
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                          No transactions yet
                        </Typography>
                      </Box>
                    )}
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          </Grid>
        </TabPanel>

        <TabPanel value={currentTab} index={3}>
          <Typography variant="h6" sx={{ mb: 3 }}>Store Settings</Typography>
          <Button
            variant="outlined"
            onClick={openVendorDialog}
            sx={{
              color: '#ff6f00',
              borderColor: '#ff6f00',
              '&:hover': { 
                borderColor: '#e65100',
                backgroundColor: 'rgba(255, 111, 0, 0.04)' 
              }
            }}
          >
            Edit Store Information
          </Button>
        </TabPanel>
      </Paper>

      {/* Product Dialog */}
      <Dialog open={productDialogOpen} onClose={() => setProductDialogOpen(false)} maxWidth="md" fullWidth>
        <DialogTitle sx={{ backgroundColor: '#1a237e', color: 'white' }}>
          {editingProduct ? 'Edit Product' : 'Add New Product'}
        </DialogTitle>
        <DialogContent sx={{ backgroundColor: '#1a237e', color: 'white' }}>
          <Box component="form" onSubmit={handleSubmit(handleCreateProduct)} sx={{ mt: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Product Name"
                  required
                  {...register('name', { required: 'Product name is required' })}
                  error={!!errors.name}
                  helperText={errors.name?.message}
                  InputProps={{ style: { color: 'white' } }}
                  sx={{
                    '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                      '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                    },
                  }}
                />
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Description"
                  multiline
                  rows={3}
                  required
                  {...register('description', { required: 'Description is required' })}
                  error={!!errors.description}
                  helperText={errors.description?.message}
                  InputProps={{ style: { color: 'white' } }}
                  sx={{
                    '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                      '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                    },
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Price"
                  type="number"
                  required
                  {...register('price', { required: 'Price is required', min: { value: 0, message: 'Price must be positive' } })}
                  error={!!errors.price}
                  helperText={errors.price?.message}
                  InputProps={{ style: { color: 'white' } }}
                  sx={{
                    '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                      '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                    },
                  }}
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Stock Quantity"
                  type="number"
                  required
                  {...register('stock', { required: 'Stock is required', min: { value: 0, message: 'Stock must be positive' } })}
                  error={!!errors.stock}
                  helperText={errors.stock?.message}
                  InputProps={{ style: { color: 'white' } }}
                  sx={{
                    '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                      '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                    },
                  }}
                />
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth>
                  <InputLabel sx={{ color: 'rgba(255,255,255,0.7)' }}>Category</InputLabel>
                  <Select
                    {...register('category', { required: 'Category is required' })}
                    error={!!errors.category}
                    sx={{
                      color: 'white',
                      '& .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: 'rgba(255,255,255,0.5)' },
                      '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#ff6f00' },
                      '& .MuiSelect-icon': { color: 'rgba(255,255,255,0.7)' }
                    }}
                  >
                    <MenuItem value="Electronics">Electronics</MenuItem>
                    <MenuItem value="Fashion">Fashion</MenuItem>
                    <MenuItem value="Home & Garden">Home & Garden</MenuItem>
                    <MenuItem value="Sports">Sports</MenuItem>
                    <MenuItem value="Books">Books</MenuItem>
                    <MenuItem value="Health & Beauty">Health & Beauty</MenuItem>
                    <MenuItem value="Automotive">Automotive</MenuItem>
                    <MenuItem value="Toys & Games">Toys & Games</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              <Grid item xs={12}>
                <TextField
                  fullWidth
                  label="Images (comma-separated URLs)"
                  placeholder="https://example.com/image1.jpg, https://example.com/image2.jpg"
                  {...register('images')}
                  InputProps={{ style: { color: 'white' } }}
                  sx={{
                    '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' },
                    '& .MuiOutlinedInput-root': {
                      '& fieldset': { borderColor: 'rgba(255,255,255,0.3)' },
                      '&:hover fieldset': { borderColor: 'rgba(255,255,255,0.5)' },
                      '&.Mui-focused fieldset': { borderColor: '#ff6f00' },
                    },
                  }}
                />
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ backgroundColor: '#1a237e' }}>
          <Button onClick={() => setProductDialogOpen(false)} sx={{ color: 'white' }}>
            Cancel
          </Button>
          <Button onClick={handleSubmit(handleCreateProduct)} variant="contained" 
            sx={{ backgroundColor: '#ff6f00', '&:hover': { backgroundColor: '#e65100' } }}>
            {editingProduct ? 'Update Product' : 'Add Product'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Payout Confirmation Dialog */}
      <Dialog open={payoutDialogOpen} onClose={() => setPayoutDialogOpen(false)}>
        <DialogTitle sx={{ backgroundColor: '#1a237e', color: 'white' }}>
          Confirm Payout Request
        </DialogTitle>
        <DialogContent sx={{ backgroundColor: '#1a237e', color: 'white' }}>
          <Typography sx={{ mb: 2 }}>
            Are you sure you want to request a payout of {formatCurrency(parseFloat(payoutAmount) || 0, currentCurrency)}?
          </Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            Funds will be transferred to your connected bank account within 2-3 business days.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ backgroundColor: '#1a237e' }}>
          <Button onClick={() => setPayoutDialogOpen(false)} sx={{ color: 'white' }}>
            Cancel
          </Button>
          <Button 
            onClick={handleRequestPayout}
            variant="contained"
            sx={{ backgroundColor: '#ff6f00', '&:hover': { backgroundColor: '#e65100' } }}
          >
            Confirm Payout
          </Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default VendorDashboardPage;
