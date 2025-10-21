import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  Avatar,
  Rating,
  Chip,
  Button,
  Tabs,
  Tab,
  CircularProgress,
  Alert,
  Divider,
  TextField,
  InputAdornment,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
} from '@mui/material';
import {
  Store as StoreIcon,
  Star as StarIcon,
  Verified as VerifiedIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  LocationOn as LocationIcon,
  Search as SearchIcon,
  FilterList as FilterIcon,
  ArrowBack as ArrowBackIcon,
} from '@mui/icons-material';

import { fetchProducts } from '../store/productSlice';
import ProductCard from '../components/ProductCard';
import axios from 'axios';
import theme from '../theme/theme';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000/api/v1';

const VendorPage = () => {
  const { vendorId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  // We'll use local state for products now instead of global state
  
  const [vendor, setVendor] = useState(null);
  const [vendorProducts, setVendorProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(0);
  
  // Search and filter states
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Use real data from vendor and calculate join date
  const averageRating = vendor?.averageRating || 0;
  const ratingCount = vendor?.ratingCount || 0;
  const joinDate = vendor?.createdAt ? new Date(vendor.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long' }) : 'Recently joined';

  useEffect(() => {
    const fetchVendorDetails = async () => {
      try {
        setLoading(true);
        // Fetch vendor details
        const vendorResponse = await axios.get(`${API_BASE_URL}/vendors/${vendorId}`);
        const vendorData = vendorResponse.data.vendor || vendorResponse.data;
        setVendor(vendorData);
        
        // Fetch products regardless of vendor status for debugging
        console.log('Vendor status:', vendorData.status);
        console.log('Fetching products for vendor:', vendorId);
        
        setProductsLoading(true);
        try {
          const productsResponse = await axios.get(`${API_BASE_URL}/vendors/${vendorId}/products`);
          console.log('Products API response:', productsResponse.data);
          const products = productsResponse.data.products || [];
          console.log('Products fetched:', products.length);
          setVendorProducts(products);
        } catch (productErr) {
          console.error('Failed to fetch vendor products:', productErr);
          console.error('Error details:', productErr.response?.data);
          setVendorProducts([]);
        }
        setProductsLoading(false);
      } catch (err) {
        setError(err.response?.data?.message || 'Failed to fetch vendor details');
      } finally {
        setLoading(false);
      }
    };

    if (vendorId) {
      fetchVendorDetails();
    }
  }, [vendorId]);

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };
  
  // Get unique categories from products
  const categories = useMemo(() => {
    const cats = vendorProducts.map(p => p.category).filter(Boolean);
    return ['all', ...new Set(cats)];
  }, [vendorProducts]);
  
  // Filter and sort products
  const filteredProducts = useMemo(() => {
    let filtered = [...vendorProducts];
    
    // Apply search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(product => 
        product.name?.toLowerCase().includes(query) ||
        product.title?.toLowerCase().includes(query) ||
        product.description?.toLowerCase().includes(query) ||
        product.category?.toLowerCase().includes(query)
      );
    }
    
    // Apply category filter
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(product => product.category === categoryFilter);
    }
    
    // Apply sorting
    switch (sortBy) {
      case 'price-low':
        filtered.sort((a, b) => (a.price || 0) - (b.price || 0));
        break;
      case 'price-high':
        filtered.sort((a, b) => (b.price || 0) - (a.price || 0));
        break;
      case 'name':
        filtered.sort((a, b) => (a.name || a.title || '').localeCompare(b.name || b.title || ''));
        break;
      case 'newest':
      default:
        filtered.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
        break;
    }
    
    return filtered;
  }, [vendorProducts, searchQuery, categoryFilter, sortBy]);

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ py: 4, minHeight: '100vh', backgroundColor: theme.colors.background.grey, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <CircularProgress sx={{ color: theme.colors.accent[500] }} size={60} />
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="xl" sx={{ py: 4, minHeight: '100vh', backgroundColor: theme.colors.background.grey }}>
        <Alert severity="error" sx={{ backgroundColor: theme.colors.background.white }}>{error}</Alert>
      </Container>
    );
  }

  if (!vendor) {
    return (
      <Container maxWidth="xl" sx={{ py: 4, minHeight: '100vh', backgroundColor: theme.colors.background.grey }}>
        <Alert severity="info" sx={{ backgroundColor: theme.colors.background.white }}>Vendor not found</Alert>
      </Container>
    );
  }

  // Product filtering is now handled by the new API endpoint

  return (
    <Container maxWidth="xl" sx={{ py: 4, minHeight: '100vh', backgroundColor: theme.colors.background.grey }}>
      {/* Back Button */}
      <Button
        startIcon={<ArrowBackIcon />}
        onClick={() => navigate(-1)}
        sx={{ 
          mb: 3, 
          color: theme.colors.text.primary,
          '&:hover': { 
            backgroundColor: theme.colors.primary[700] 
          }
        }}
      >
        Back
      </Button>
      
      {/* Vendor Header */}
      <Card sx={{ mb: 4, backgroundColor: theme.colors.background.main, color: 'white' }}>
        <Box
          sx={{
            height: 200,
            background: `linear-gradient(135deg, ${theme.colors.primary[800]} 0%, ${theme.colors.primary[700]} 100%)`,
            position: 'relative',
          }}
        >
          <Box
            sx={{
              position: 'absolute',
              bottom: -50,
              left: 32,
              display: 'flex',
              alignItems: 'flex-end',
              gap: 3,
            }}
          >
            <Avatar
              sx={{
                width: 100,
                height: 100,
                backgroundColor: theme.colors.primary[700],
                fontSize: 36,
                fontWeight: 'bold',
                border: '4px solid white',
              }}
            >
              {vendor.name?.charAt(0)?.toUpperCase()}
            </Avatar>
            <Box sx={{ pb: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 1 }}>
                <Typography variant="h4" component="h1" sx={{ fontWeight: 'bold' }}>
                  {vendor.name}
                </Typography>
                {vendor.status === 'active' && (
                  <Chip
                    icon={<VerifiedIcon />}
                    label="Verified Vendor"
                    sx={{
                      backgroundColor: '#4caf50',
                      color: 'white',
                    }}
                  />
                )}
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                {ratingCount > 0 ? (
                  <>
                    <Rating value={averageRating} precision={0.1} readOnly size="small" />
                    <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                      {averageRating.toFixed(1)} ({ratingCount} {ratingCount === 1 ? 'review' : 'reviews'})
                    </Typography>
                  </>
                ) : (
                  <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.6)' }}>
                    No ratings yet
                  </Typography>
                )}
              </Box>
            </Box>
          </Box>
        </Box>
        <CardContent sx={{ pt: 8, pb: 3 }}>
          <Grid container spacing={3}>
            <Grid item xs={12} md={8}>
              <Typography variant="body1" sx={{ mb: 3, color: 'rgba(255,255,255,0.9)' }}>
                {vendor.description || 'A trusted vendor offering quality products and excellent customer service.'}
              </Typography>
            </Grid>
            <Grid item xs={12} md={4}>
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <EmailIcon sx={{ fontSize: 20 }} />
                  <Typography variant="body2">{vendor.email}</Typography>
                </Box>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                  <StoreIcon sx={{ fontSize: 20 }} />
                  <Typography variant="body2">Member since {joinDate}</Typography>
                </Box>
              </Box>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Box sx={{ mb: 3 }}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          sx={{
            backgroundColor: theme.colors.background.white,
            borderRadius: theme.borderRadius.md,
            padding: 1,
            '& .MuiTab-root': {
              color: theme.colors.text.tertiary,
              fontWeight: 500,
              '&.Mui-selected': {
                color: theme.colors.accent[600],
                fontWeight: 600,
              },
            },
            '& .MuiTabs-indicator': {
              backgroundColor: theme.colors.accent[500],
              height: 3,
            },
          }}
        >
          <Tab label={`Products (${filteredProducts.length}/${vendorProducts.length})`} />
          <Tab label="About" />
          <Tab label="Reviews" />
        </Tabs>
      </Box>

      {/* Tab Content */}
      {activeTab === 0 && (
        <Box>
          <Box sx={{ mb: 4 }}>
            <Typography variant="h5" sx={{ color: theme.colors.text.dark, fontWeight: 'bold', mb: 3 }}>
              Products from {vendor.name}
            </Typography>
            
            {/* Search and Filter Controls */}
            <Card sx={{ backgroundColor: theme.colors.background.white, p: 2.5, mb: 3 }}>
              <Grid container spacing={2} alignItems="center">
                {/* Search Field */}
                <Grid item xs={12} md={5}>
                  <TextField
                    fullWidth
                    placeholder="Search products..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    InputProps={{
                      startAdornment: (
                        <InputAdornment position="start">
                          <SearchIcon sx={{ color: theme.colors.primary[600] }} />
                        </InputAdornment>
                      ),
                    }}
                    sx={{
                      '& .MuiOutlinedInput-root': {
                        backgroundColor: theme.colors.primary[100],
                        '& fieldset': { borderColor: theme.colors.primary[300] },
                        '&:hover fieldset': { borderColor: theme.colors.accent[400] },
                        '&.Mui-focused fieldset': { borderColor: theme.colors.accent[500] },
                      },
                      '& .MuiInputBase-input': {
                        color: theme.colors.text.dark,
                      },
                      '& .MuiInputBase-input::placeholder': {
                        color: theme.colors.text.secondary,
                        opacity: 1,
                      },
                    }}
                  />
                </Grid>
                
                {/* Category Filter */}
                <Grid item xs={12} sm={6} md={3.5}>
                  <FormControl fullWidth>
                    <InputLabel sx={{ color: theme.colors.text.secondary, '&.Mui-focused': { color: theme.colors.accent[500] } }}>Category</InputLabel>
                    <Select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      label="Category"
                      sx={{
                        backgroundColor: theme.colors.primary[100],
                        color: theme.colors.text.dark,
                        '& fieldset': { borderColor: theme.colors.primary[300] },
                        '&:hover fieldset': { borderColor: theme.colors.accent[400] },
                        '&.Mui-focused fieldset': { borderColor: theme.colors.accent[500] },
                      }}
                    >
                      {categories.map(cat => (
                        <MenuItem key={cat} value={cat}>
                          {cat === 'all' ? 'All Categories' : cat}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>
                
                {/* Sort By */}
                <Grid item xs={12} sm={6} md={3.5}>
                  <FormControl fullWidth>
                    <InputLabel sx={{ color: theme.colors.text.secondary, '&.Mui-focused': { color: theme.colors.accent[500] } }}>Sort By</InputLabel>
                    <Select
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value)}
                      label="Sort By"
                      sx={{
                        backgroundColor: theme.colors.primary[100],
                        color: theme.colors.text.dark,
                        '& fieldset': { borderColor: theme.colors.primary[300] },
                        '&:hover fieldset': { borderColor: theme.colors.accent[400] },
                        '&.Mui-focused fieldset': { borderColor: theme.colors.accent[500] },
                      }}
                    >
                      <MenuItem value="newest">Newest First</MenuItem>
                      <MenuItem value="price-low">Price: Low to High</MenuItem>
                      <MenuItem value="price-high">Price: High to Low</MenuItem>
                      <MenuItem value="name">Name: A to Z</MenuItem>
                    </Select>
                  </FormControl>
                </Grid>
              </Grid>
              
              {/* Results Count */}
              <Box sx={{ mt: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <Typography variant="body2" sx={{ color: theme.colors.text.tertiary }}>
                  {filteredProducts.length} {filteredProducts.length === 1 ? 'product' : 'products'} found
                </Typography>
                {(searchQuery || categoryFilter !== 'all') && (
                  <Button
                    size="small"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                    }}
                    sx={{ color: theme.colors.accent[500], fontWeight: 600 }}
                  >
                    Clear Filters
                  </Button>
                )}
              </Box>
            </Card>
          </Box>
          
          {filteredProducts.length === 0 && vendorProducts.length === 0 && !productsLoading ? (
            <Box sx={{ textAlign: 'center', py: 8, backgroundColor: theme.colors.background.white, borderRadius: theme.borderRadius.lg }}>
              <Typography variant="h6" sx={{ color: theme.colors.text.tertiary, mb: 2 }}>
                No products yet
              </Typography>
              <Typography variant="body2" sx={{ color: theme.colors.text.tertiary }}>
                This vendor hasn't listed any products yet. Check back later!
              </Typography>
            </Box>
          ) : filteredProducts.length === 0 && vendorProducts.length > 0 ? (
            <Box sx={{ textAlign: 'center', py: 8, backgroundColor: theme.colors.background.white, borderRadius: theme.borderRadius.lg }}>
              <Typography variant="h6" sx={{ color: theme.colors.text.tertiary, mb: 2 }}>
                No products found
              </Typography>
              <Typography variant="body2" sx={{ color: theme.colors.text.tertiary }}>
                Try adjusting your search or filter criteria
              </Typography>
            </Box>
          ) : productsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress sx={{ color: theme.colors.accent[500] }} />
            </Box>
          ) : (
            <Box 
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'repeat(auto-fill, minmax(180px, 1fr))',
                  sm: 'repeat(auto-fill, minmax(200px, 1fr))',
                  md: 'repeat(auto-fill, minmax(220px, 1fr))',
                  lg: 'repeat(auto-fill, minmax(240px, 1fr))'
                },
                gap: 2,
                pb: 4
              }}
            >
              {filteredProducts.map((product) => (
                <ProductCard key={product._id || product.id} product={product} />
              ))}
            </Box>
          )}
        </Box>
      )}

      {activeTab === 1 && (
        <Box>
          <Typography variant="h5" sx={{ color: theme.colors.text.dark, fontWeight: 'bold', mb: 3 }}>
            About {vendor.name}
          </Typography>
          <Card sx={{ backgroundColor: theme.colors.background.white, color: theme.colors.text.dark }}>
            <CardContent>
              <Typography variant="body1" sx={{ mb: 3 }}>
                {vendor.description || 'This vendor is committed to providing high-quality products and exceptional customer service.'}
              </Typography>
              <Divider sx={{ my: 2, backgroundColor: theme.colors.primary[300] }} />
              <Grid container spacing={2}>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                    Store Information
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    Status: {vendor.status === 'active' ? 'Active' : 'Inactive'}
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    Member since: {joinDate}
                  </Typography>
                  <Typography variant="body2">
                    Products: {vendorProducts.length}
                  </Typography>
                </Grid>
                <Grid item xs={12} sm={6}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 'bold', mb: 1 }}>
                    Contact Information
                  </Typography>
                  <Typography variant="body2" sx={{ mb: 1 }}>
                    Email: {vendor.email}
                  </Typography>
                </Grid>
              </Grid>
            </CardContent>
          </Card>
        </Box>
      )}

      {activeTab === 2 && (
        <Box>
          <Typography variant="h5" sx={{ color: theme.colors.text.dark, fontWeight: 'bold', mb: 3 }}>
            Customer Reviews
          </Typography>
          <Card sx={{ backgroundColor: theme.colors.background.white, color: theme.colors.text.dark }}>
            <CardContent>
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="h6" sx={{ color: theme.colors.text.tertiary, mb: 2 }}>
                  Reviews coming soon
                </Typography>
                <Typography variant="body2" sx={{ color: theme.colors.text.tertiary }}>
                  Customer review system will be available in the next update.
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Box>
      )}
    </Container>
  );
};

export default VendorPage;
