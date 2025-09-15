import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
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
} from '@mui/material';
import {
  Store as StoreIcon,
  Star as StarIcon,
  Verified as VerifiedIcon,
  Email as EmailIcon,
  Phone as PhoneIcon,
  LocationOn as LocationIcon,
} from '@mui/icons-material';

import { fetchProducts } from '../store/productSlice';
import ProductCard from '../components/ProductCard';
import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:4000/api/v1';

const VendorPage = () => {
  const { vendorId } = useParams();
  const dispatch = useDispatch();
  
  // We'll use local state for products now instead of global state
  
  const [vendor, setVendor] = useState(null);
  const [vendorProducts, setVendorProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState(0);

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
        
        // Only fetch products if vendor status is active
        if (vendorData.status === 'active') {
          setProductsLoading(true);
          try {
            const productsResponse = await axios.get(`${API_BASE_URL}/vendors/${vendorId}/products`);
            setVendorProducts(productsResponse.data.products || []);
          } catch (productErr) {
            console.warn('Failed to fetch vendor products:', productErr.message);
            setVendorProducts([]);
          }
          setProductsLoading(false);
        }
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

  if (loading) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Box sx={{ display: 'flex', justifyContent: 'center' }}>
          <CircularProgress />
        </Box>
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Alert severity="error">{error}</Alert>
      </Container>
    );
  }

  if (!vendor) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Alert severity="info">Vendor not found</Alert>
      </Container>
    );
  }

  // Product filtering is now handled by the new API endpoint

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      {/* Vendor Header */}
      <Card sx={{ mb: 4, backgroundColor: '#1a237e', color: 'white' }}>
        <Box
          sx={{
            height: 200,
            background: 'linear-gradient(135deg, #1a237e 0%, #3f51b5 100%)',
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
                backgroundColor: '#ff6f00',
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
            '& .MuiTab-root': {
              color: 'rgba(255,255,255,0.7)',
              '&.Mui-selected': {
                color: '#ff6f00',
              },
            },
            '& .MuiTabs-indicator': {
              backgroundColor: '#ff6f00',
            },
          }}
        >
          <Tab label={`Products (${vendorProducts.length})`} />
          <Tab label="About" />
          <Tab label="Reviews" />
        </Tabs>
      </Box>

      {/* Tab Content */}
      {activeTab === 0 && (
        <Box>
          <Typography variant="h5" sx={{ color: 'white', mb: 3 }}>
            Products from {vendor.name}
          </Typography>
          
          {vendor.status !== 'active' ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.7)', mb: 2 }}>
                Store Currently Inactive
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                This vendor's store is not currently active.
              </Typography>
            </Box>
          ) : productsLoading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : vendorProducts.length === 0 ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.7)', mb: 2 }}>
                No products yet
              </Typography>
              <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
                This vendor hasn't listed any products yet. Check back later!
              </Typography>
            </Box>
          ) : (
            <Grid 
              container 
              spacing={3}
              sx={{
                display: 'grid',
                gridTemplateColumns: {
                  xs: 'repeat(auto-fit, minmax(280px, 1fr))',
                  sm: 'repeat(auto-fit, minmax(300px, 1fr))',
                  md: 'repeat(auto-fit, minmax(320px, 1fr))'
                },
                gap: 3,
                justifyContent: 'center'
              }}
            >
              {vendorProducts.map((product) => (
                <ProductCard key={product._id || product.id} product={product} />
              ))}
            </Grid>
          )}
        </Box>
      )}

      {activeTab === 1 && (
        <Box>
          <Typography variant="h5" sx={{ color: 'white', mb: 3 }}>
            About {vendor.name}
          </Typography>
          <Card sx={{ backgroundColor: '#1a237e', color: 'white' }}>
            <CardContent>
              <Typography variant="body1" sx={{ mb: 3 }}>
                {vendor.description || 'This vendor is committed to providing high-quality products and exceptional customer service.'}
              </Typography>
              <Divider sx={{ my: 2, backgroundColor: 'rgba(255,255,255,0.1)' }} />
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
          <Typography variant="h5" sx={{ color: 'white', mb: 3 }}>
            Customer Reviews
          </Typography>
          <Card sx={{ backgroundColor: '#1a237e', color: 'white' }}>
            <CardContent>
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="h6" sx={{ color: 'rgba(255,255,255,0.7)', mb: 2 }}>
                  Reviews coming soon
                </Typography>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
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
