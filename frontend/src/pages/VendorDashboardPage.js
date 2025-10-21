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
  Radio,
  RadioGroup,
  FormControlLabel,
  FormLabel,
  Input,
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
  CloudUpload as CloudUploadIcon,
  Image as ImageIcon,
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

  // Consistent form field styles
  const formFieldStyles = {
    '& .MuiInputLabel-root': { 
      color: '#a0aec0',
      fontSize: '16px'
    },
    '& .MuiOutlinedInput-root': {
      backgroundColor: '#4a5568',
      '& fieldset': { borderColor: '#718096' },
      '&:hover fieldset': { borderColor: '#e2e8f0' },
      '&.Mui-focused fieldset': { 
        borderColor: '#4299e1',
        borderWidth: '2px'
      },
    },
    '& .MuiFormHelperText-root': {
      color: '#fc8181'
    },
    '& .MuiSelect-icon': { 
      color: '#a0aec0' 
    }
  };
  
  const [currentTab, setCurrentTab] = useState(0);
  const [vendor, setVendor] = useState(null);
  const [products, setProducts] = useState([]);
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [productDialogOpen, setProductDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [vendorDialogOpen, setVendorDialogOpen] = useState(false);
  const [payoutDialogOpen, setPayoutDialogOpen] = useState(false);
  const [payoutAmount, setPayoutAmount] = useState('');
  const [stripeAccount, setStripeAccount] = useState(null);
  const [imageUploadMethod, setImageUploadMethod] = useState('url'); // 'url' or 'file'
  const [uploadedImages, setUploadedImages] = useState([]);
  const [imageUrls, setImageUrls] = useState('');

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
      setLoading(true);
      setError('');
      
      console.log('Form data received:', data);
      console.log('Current vendor:', vendor);
      
      const token = localStorage.getItem('token');
      
      // Validation
      if (!data.name || !data.description || !data.price || !data.stock || !data.category) {
        setError('Please fill in all required fields');
        setLoading(false);
        return;
      }
      
      // Handle images based on upload method
      let images = [];
      if (imageUploadMethod === 'url' && imageUrls) {
        images = imageUrls.split(',').map(url => url.trim()).filter(url => url);
      } else if (imageUploadMethod === 'file' && uploadedImages.length > 0) {
        images = uploadedImages;
      }
      
      const productData = {
        name: data.name,
        description: data.description,
        price: parseFloat(data.price),
        stock: parseInt(data.stock),
        category: data.category,
        condition: data.condition || 'New',
        color: data.color || '',
        vendor: vendor._id,
        images: images,
      };
      
      console.log('Sending product data:', productData);

      if (editingProduct) {
        await axios.put(`${API_BASE_URL}/vendors/${vendor._id}/products/${editingProduct._id}`, productData, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
      } else {
        await axios.post(`${API_BASE_URL}/vendors/${vendor._id}/products`, productData, {
          headers: { 'Authorization': `Bearer ${token}` }
        });
      }
      
      setSuccess(editingProduct ? 'Product updated successfully!' : 'Product added successfully!');
      setProductDialogOpen(false);
      reset();
      setEditingProduct(null);
      setImageUrls('');
      setUploadedImages([]);
      setImageUploadMethod('url');
      fetchVendorData();
    } catch (err) {
      console.error('Product save error:', err);
      setError(err.response?.data?.message || 'Failed to save product');
    } finally {
      setLoading(false);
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

  const handleFileUpload = (event) => {
    const files = Array.from(event.target.files);
    const imagePromises = files.map(file => {
      return new Promise((resolve, reject) => {
        if (!file.type.startsWith('image/')) {
          reject(new Error('Only image files are allowed'));
          return;
        }
        
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
    });
    
    Promise.all(imagePromises)
      .then(base64Images => {
        setUploadedImages(prev => [...prev, ...base64Images]);
      })
      .catch(error => {
        setError('Error uploading images: ' + error.message);
      });
  };

  const removeUploadedImage = (index) => {
    setUploadedImages(prev => prev.filter((_, i) => i !== index));
  };

  const openProductDialog = (product = null) => {
    setEditingProduct(product);
    setError('');
    setSuccess('');
    setLoading(false);
    
    if (product) {
      // Pre-fill form for editing
      setValue('name', product.name);
      setValue('description', product.description);
      setValue('price', product.price);
      setValue('stock', product.stock);
      setValue('category', product.category);
      setValue('condition', product.condition || 'New');
      setValue('color', product.color || '');
      if (product.images && product.images.length > 0) {
        setImageUrls(product.images.join(', '));
        setImageUploadMethod('url');
      }
    } else {
      reset();
      setImageUrls('');
      setUploadedImages([]);
      setImageUploadMethod('url');
    }
    setProductDialogOpen(true);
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
        <Paper sx={{ p: 4, textAlign: 'center', backgroundColor: '#2d3748', color: 'white' }}>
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
          <DialogTitle sx={{ backgroundColor: '#2d3748', color: 'white', borderBottom: '1px solid #4a5568' }}>
            Create Vendor Account
          </DialogTitle>
          <DialogContent sx={{ backgroundColor: '#2d3748', color: 'white' }}>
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
          <DialogActions sx={{ backgroundColor: '#2d3748', borderTop: '1px solid #4a5568' }}>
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
    { title: 'Total Products', value: products.length, icon: <InventoryIcon />, color: '#f97316' },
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
            <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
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
      <Dialog open={productDialogOpen} onClose={() => setProductDialogOpen(false)} maxWidth="lg" fullWidth>
        <DialogTitle sx={{ 
          backgroundColor: '#2d3748', 
          color: 'white', 
          borderBottom: '1px solid #4a5568',
          fontSize: '1.25rem',
          fontWeight: 'bold'
        }}>
          {editingProduct ? 'Edit Product' : 'Add New Product'}
        </DialogTitle>
        <DialogContent sx={{ backgroundColor: '#2d3748', color: 'white', minHeight: '500px' }}>
          {error && (
            <Alert severity="error" sx={{ mb: 2, backgroundColor: '#742a2a', color: '#fed7d7' }}>
              {error}
            </Alert>
          )}
          {success && (
            <Alert severity="success" sx={{ mb: 2, backgroundColor: '#276749', color: '#c6f6d5' }}>
              {success}
            </Alert>
          )}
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
                  InputProps={{ 
                    style: { color: 'white', fontSize: '16px' } 
                  }}
                  sx={formFieldStyles}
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
                  InputProps={{ style: { color: 'white', fontSize: '16px' } }}
                  sx={formFieldStyles}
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
                  InputProps={{ style: { color: 'white', fontSize: '16px' } }}
                  sx={formFieldStyles}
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
                  InputProps={{ style: { color: 'white', fontSize: '16px' } }}
                  sx={formFieldStyles}
                />
              </Grid>
              <Grid item xs={12}>
                <FormControl fullWidth sx={formFieldStyles} error={!!errors.category}>
                  <InputLabel sx={{ color: '#a0aec0', fontSize: '16px' }}>Category</InputLabel>
                  <Select
                    {...register('category', { required: 'Category is required' })}
                    sx={{
                      color: 'white',
                      fontSize: '16px',
                      backgroundColor: '#4a5568'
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
                    <MenuItem value="Other">Other</MenuItem>
                  </Select>
                  {errors.category && (
                    <Typography variant="caption" sx={{ color: '#fc8181', mt: 1, ml: 2 }}>
                      {errors.category.message}
                    </Typography>
                  )}
                </FormControl>
              </Grid>
              
              {/* Condition Field */}
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth sx={formFieldStyles}>
                  <InputLabel sx={{ color: '#a0aec0', fontSize: '16px' }}>Condition</InputLabel>
                  <Select
                    {...register('condition')}
                    sx={{
                      color: 'white',
                      fontSize: '16px',
                      backgroundColor: '#4a5568'
                    }}
                  >
                    <MenuItem value="New">New</MenuItem>
                    <MenuItem value="Like New">Like New</MenuItem>
                    <MenuItem value="Good">Good</MenuItem>
                    <MenuItem value="Fair">Fair</MenuItem>
                    <MenuItem value="Used">Used</MenuItem>
                  </Select>
                </FormControl>
              </Grid>
              
              {/* Color Field */}
              <Grid item xs={12} sm={6}>
                <TextField
                  fullWidth
                  label="Color"
                  placeholder="e.g., Black, White, Blue"
                  {...register('color')}
                  InputProps={{ style: { color: 'white', fontSize: '16px' } }}
                  sx={formFieldStyles}
                />
              </Grid>
              
              <Grid item xs={12}>
                <FormControl component="fieldset">
                  <FormLabel component="legend" sx={{ color: '#a0aec0', mb: 2, fontSize: '16px', fontWeight: 'bold' }}>
                    Product Images
                  </FormLabel>
                  <RadioGroup
                    value={imageUploadMethod}
                    onChange={(e) => setImageUploadMethod(e.target.value)}
                    sx={{ mb: 3, flexDirection: 'row' }}
                  >
                    <FormControlLabel
                      value="url"
                      control={<Radio sx={{ color: '#4299e1', '&.Mui-checked': { color: '#4299e1' } }} />}
                      label={<span style={{ color: 'white', fontSize: '16px' }}>Image URLs</span>}
                    />
                    <FormControlLabel
                      value="file"
                      control={<Radio sx={{ color: '#4299e1', '&.Mui-checked': { color: '#4299e1' } }} />}
                      label={<span style={{ color: 'white', fontSize: '16px' }}>Upload Files</span>}
                    />
                  </RadioGroup>

                  {imageUploadMethod === 'url' ? (
                    <TextField
                      fullWidth
                      label="Images (comma-separated URLs)"
                      placeholder="https://example.com/image1.jpg, https://example.com/image2.jpg"
                      value={imageUrls}
                      onChange={(e) => setImageUrls(e.target.value)}
                      multiline
                      rows={2}
                      InputProps={{ style: { color: 'white', fontSize: '16px' } }}
                      sx={formFieldStyles}
                    />
                  ) : (
                    <Box>
                      <Button
                        component="label"
                        variant="outlined"
                        startIcon={<CloudUploadIcon />}
                        sx={{
                          color: '#4299e1',
                          borderColor: '#4299e1',
                          mb: 2,
                          py: 1.5,
                          px: 3,
                          fontSize: '16px',
                          '&:hover': {
                            borderColor: '#3182ce',
                            backgroundColor: 'rgba(66, 153, 225, 0.1)'
                          }
                        }}
                      >
                        Upload Images
                        <input
                          type="file"
                          hidden
                          multiple
                          accept="image/*"
                          onChange={handleFileUpload}
                        />
                      </Button>
                      
                      {uploadedImages.length > 0 && (
                        <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', mt: 2 }}>
                          {uploadedImages.map((image, index) => (
                            <Box key={index} sx={{ position: 'relative' }}>
                              <img
                                src={image}
                                alt={`Upload ${index + 1}`}
                                style={{
                                  width: '80px',
                                  height: '80px',
                                  objectFit: 'cover',
                                  borderRadius: '4px',
                                  border: '1px solid rgba(255,255,255,0.3)'
                                }}
                              />
                              <IconButton
                                onClick={() => removeUploadedImage(index)}
                                sx={{
                                  position: 'absolute',
                                  top: -8,
                                  right: -8,
                                  backgroundColor: '#f44336',
                                  color: 'white',
                                  width: 20,
                                  height: 20,
                                  '&:hover': { backgroundColor: '#d32f2f' }
                                }}
                              >
                                ×
                              </IconButton>
                            </Box>
                          ))}
                        </Box>
                      )}
                    </Box>
                  )}
                </FormControl>
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions sx={{ backgroundColor: '#2d3748', borderTop: '1px solid #4a5568', p: 2 }}>
          <Button 
            onClick={() => {
              setProductDialogOpen(false);
              reset();
              setImageUrls('');
              setUploadedImages([]);
              setImageUploadMethod('url');
              setEditingProduct(null);
            }} 
            sx={{ 
              color: '#a0aec0', 
              '&:hover': { backgroundColor: 'rgba(160, 174, 192, 0.1)' }
            }}
          >
            Cancel
          </Button>
          <Button 
            onClick={handleSubmit(handleCreateProduct)} 
            variant="contained"
            disabled={loading}
            sx={{ 
              backgroundColor: '#f97316', 
              '&:hover': { backgroundColor: '#ea580c' },
              '&:disabled': { backgroundColor: '#718096' },
              ml: 2,
              px: 3
            }}
          >
            {loading ? 'Saving...' : (editingProduct ? 'Update Product' : 'Add Product')}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Payout Confirmation Dialog */}
      <Dialog open={payoutDialogOpen} onClose={() => setPayoutDialogOpen(false)}>
        <DialogTitle sx={{ backgroundColor: '#2d3748', color: 'white' }}>
          Confirm Payout Request
        </DialogTitle>
        <DialogContent sx={{ backgroundColor: '#2d3748', color: 'white' }}>
          <Typography sx={{ mb: 2 }}>
            Are you sure you want to request a payout of {formatCurrency(parseFloat(payoutAmount) || 0, currentCurrency)}?
          </Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            Funds will be transferred to your connected bank account within 2-3 business days.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ backgroundColor: '#2d3748' }}>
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
