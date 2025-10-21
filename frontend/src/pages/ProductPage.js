import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  Rating,
  Button,
  IconButton,
  Chip,
  CircularProgress,
  Alert,
  Divider,
  Avatar,
  Tabs,
  Tab,
  Snackbar,
} from '@mui/material';
import {
  ShoppingCart as CartIcon,
  Favorite as FavoriteIcon,
  FavoriteBorder as FavoriteBorderIcon,
  Add as AddIcon,
  Remove as RemoveIcon,
  Store as StoreIcon,
  Share as ShareIcon,
  Security as SecurityIcon,
  LocalShipping as ShippingIcon,
  Verified as VerifiedIcon,
  CheckCircle as CheckIcon,
  ArrowBack as ArrowBackIcon,
} from '@mui/icons-material';

import { fetchProductById, addToFavorites, removeFromFavorites } from '../store/productSlice';
import { addToCart } from '../store/cartSlice';
import { formatCurrency } from '../utils/currency';
import theme from '../theme/theme';

const ProductPage = () => {
  const { productId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const { currentProduct: product, isLoading, error, favorites } = useSelector(state => state.products);
  const { isAuthenticated } = useSelector(state => state.auth);
  
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [activeTab, setActiveTab] = useState(0);
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const isFavorite = favorites.includes(productId);
  
  // Get product images
  const productImages = product?.images && product.images.length > 0 
    ? product.images 
    : product?.image 
    ? [product.image] 
    : [];

  useEffect(() => {
    if (productId) {
      dispatch(fetchProductById(productId));
    }
  }, [productId, dispatch]);

  const handleAddToCart = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      await dispatch(addToCart({ productId, quantity })).unwrap();
      navigate('/cart');
    } catch (error) {
      setSnackbar({ open: true, message: error || 'Failed to add to cart', severity: 'error' });
    }
  };

  const handleToggleFavorite = () => {
    if (isFavorite) {
      dispatch(removeFromFavorites(productId));
      setSnackbar({ open: true, message: 'Removed from favorites', severity: 'info' });
    } else {
      dispatch(addToFavorites(productId));
      setSnackbar({ open: true, message: 'Added to favorites!', severity: 'success' });
    }
  };

  const handleQuantityChange = (change) => {
    const newQuantity = quantity + change;
    if (newQuantity >= 1 && newQuantity <= (product?.stock || 999)) {
      setQuantity(newQuantity);
    }
  };

  const handleTabChange = (event, newValue) => {
    setActiveTab(newValue);
  };

  if (isLoading) {
    return (
      <Container maxWidth="xl" sx={{ 
        py: 4, 
        minHeight: '100vh', 
        backgroundColor: theme.colors.background.grey,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <CircularProgress sx={{ color: theme.colors.accent[500] }} size={60} />
      </Container>
    );
  }

  if (error) {
    return (
      <Container maxWidth="xl" sx={{ py: 4, minHeight: '100vh', backgroundColor: theme.colors.background.grey }}>
        <Alert severity="error" sx={{ backgroundColor: theme.colors.background.white }}>
          {error}
        </Alert>
      </Container>
    );
  }

  if (!product) {
    return (
      <Container maxWidth="xl" sx={{ py: 4, minHeight: '100vh', backgroundColor: theme.colors.background.grey }}>
        <Alert severity="info" sx={{ backgroundColor: theme.colors.background.white }}>
          Product not found
        </Alert>
      </Container>
    );
  }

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
      
      <Grid container spacing={4}>
        {/* Product Images Gallery */}
        <Grid item xs={12} md={6}>
          <Card sx={{ backgroundColor: theme.colors.background.white, borderRadius: theme.borderRadius.lg }}>
            {/* Main Image */}
            <Box sx={{ position: 'relative', height: 500, backgroundColor: theme.colors.primary[100] }}>
              {productImages.length > 0 ? (
                <img
                  src={productImages[selectedImage]}
                  alt={product.name}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: 'contain',
                    padding: '16px',
                  }}
                />
              ) : (
                <Box sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  height: '100%',
                  color: theme.colors.primary[500]
                }}>
                  <Typography variant="h6">No Image Available</Typography>
                </Box>
              )}
              
              {/* Share Button */}
              <IconButton
                sx={{
                  position: 'absolute',
                  top: 16,
                  right: 16,
                  backgroundColor: 'white',
                  boxShadow: 2,
                  '&:hover': { backgroundColor: theme.colors.primary[100] }
                }}
              >
                <ShareIcon sx={{ color: theme.colors.primary[700] }} />
              </IconButton>
            </Box>
            
            {/* Thumbnail Images */}
            {productImages.length > 1 && (
              <Box sx={{ display: 'flex', gap: 1, p: 2, overflowX: 'auto' }}>
                {productImages.map((image, index) => (
                  <Box
                    key={index}
                    sx={{
                      minWidth: 80,
                      height: 80,
                      cursor: 'pointer',
                      border: selectedImage === index 
                        ? `3px solid ${theme.colors.accent[500]}` 
                        : `1px solid ${theme.colors.primary[300]}`,
                      borderRadius: theme.borderRadius.md,
                      overflow: 'hidden',
                      backgroundColor: theme.colors.primary[100],
                      '&:hover': {
                        borderColor: theme.colors.accent[400],
                      }
                    }}
                    onClick={() => setSelectedImage(index)}
                  >
                    <img
                      src={image}
                      alt={`${product.name} ${index + 1}`}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                      }}
                    />
                  </Box>
                ))}
              </Box>
            )}
          </Card>
        </Grid>

        {/* Product Details */}
        <Grid item xs={12} md={6}>
          <Box>
            {/* Product Title */}
            <Typography 
              variant="h4" 
              component="h1" 
              sx={{ 
                mb: 2, 
                fontWeight: 'bold',
                color: theme.colors.text.dark
              }}
            >
              {product.name || product.title}
            </Typography>
            
            {/* Category and Condition */}
            <Box sx={{ display: 'flex', gap: 1, mb: 2, flexWrap: 'wrap' }}>
              {product.category && (
                <Chip
                  label={product.category}
                  sx={{
                    backgroundColor: theme.colors.primary[700],
                    color: 'white',
                    fontWeight: 600,
                  }}
                />
              )}
              {product.condition && (
                <Chip
                  label={product.condition}
                  sx={{
                    backgroundColor: theme.colors.primary[200],
                    color: theme.colors.text.dark,
                    fontWeight: 500,
                  }}
                />
              )}
              {product.color && (
                <Chip
                  label={`Color: ${product.color}`}
                  sx={{
                    backgroundColor: theme.colors.primary[200],
                    color: theme.colors.text.dark,
                    fontWeight: 500,
                  }}
                />
              )}
            </Box>

            {/* Price */}
            <Typography 
              variant="h3" 
              sx={{ 
                color: theme.colors.accent[600], 
                fontWeight: 'bold', 
                mb: 3 
              }}
            >
              {formatCurrency(product.price || 0)}
            </Typography>

            {/* Description */}
            <Card sx={{ backgroundColor: theme.colors.background.white, mb: 3, p: 2 }}>
              <Typography 
                variant="h6" 
                sx={{ 
                  mb: 1.5, 
                  fontWeight: 600,
                  color: theme.colors.text.dark 
                }}
              >
                Product Description
              </Typography>
              <Typography 
                variant="body1" 
                sx={{ 
                  color: theme.colors.text.tertiary,
                  lineHeight: 1.7
                }}
              >
                {product.description || 'No description available for this product.'}
              </Typography>
            </Card>

            {/* Stock Status */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Chip
                icon={product.stock > 0 ? <CheckIcon /> : undefined}
                label={product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
                sx={{
                  backgroundColor: product.stock > 0 ? theme.colors.success : theme.colors.error,
                  color: 'white',
                  fontWeight: 600,
                  px: 1,
                }}
              />
              {product.stock > 0 && product.stock <= 10 && (
                <Chip
                  label="Low Stock - Order Soon!"
                  size="small"
                  sx={{ 
                    backgroundColor: theme.colors.warning, 
                    color: 'white',
                    fontWeight: 600,
                  }}
                />
              )}
            </Box>

            {/* Quantity Selector and Add to Cart */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center' }}>
                <Typography variant="body1" sx={{ mr: 2, fontWeight: 500, color: theme.colors.text.dark }}>
                  Quantity:
                </Typography>
                <Box sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  backgroundColor: theme.colors.background.white, 
                  border: `1px solid ${theme.colors.primary[300]}`,
                  borderRadius: theme.borderRadius.md 
                }}>
                  <IconButton
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1}
                    sx={{ color: theme.colors.primary[700] }}
                  >
                    <RemoveIcon />
                  </IconButton>
                  <Typography 
                    variant="h6" 
                    sx={{ 
                      px: 3, 
                      minWidth: 50, 
                      textAlign: 'center',
                      color: theme.colors.text.dark
                    }}
                  >
                    {quantity}
                  </Typography>
                  <IconButton
                    onClick={() => handleQuantityChange(1)}
                    disabled={quantity >= (product.stock || 999)}
                    sx={{ color: theme.colors.primary[700] }}
                  >
                    <AddIcon />
                  </IconButton>
                </Box>
              </Box>

              <Button
                variant="contained"
                size="large"
                startIcon={<CartIcon />}
                onClick={handleAddToCart}
                disabled={product.stock === 0}
                sx={{
                  backgroundColor: theme.colors.accent[500],
                  '&:hover': { backgroundColor: theme.colors.accent[600] },
                  px: 4,
                  py: 1.5,
                  fontWeight: 600,
                  fontSize: '1.05rem',
                  textTransform: 'none',
                }}
              >
                Add to Cart
              </Button>

              <IconButton
                onClick={handleToggleFavorite}
                sx={{
                  color: isFavorite ? theme.colors.error : theme.colors.primary[600],
                  backgroundColor: theme.colors.background.white,
                  border: `1px solid ${theme.colors.primary[300]}`,
                  '&:hover': { 
                    color: theme.colors.error,
                    backgroundColor: theme.colors.primary[100],
                  }
                }}
              >
                {isFavorite ? <FavoriteIcon /> : <FavoriteBorderIcon />}
              </IconButton>
            </Box>

            {/* Vendor Info */}
            {product.vendor && (
              <Card sx={{ 
                backgroundColor: theme.colors.background.white, 
                mb: 3,
                border: `1px solid ${theme.colors.primary[300]}`
              }}>
                <CardContent>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                    <Avatar sx={{ 
                      backgroundColor: theme.colors.primary[700],
                      width: 56,
                      height: 56,
                    }}>
                      <StoreIcon sx={{ fontSize: 32 }} />
                    </Avatar>
                    <Box sx={{ flexGrow: 1 }}>
                      <Typography variant="subtitle1" sx={{ fontWeight: 600, color: theme.colors.text.dark }}>
                        {product.vendor.name || 'Verified Seller'}
                      </Typography>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                        <VerifiedIcon sx={{ fontSize: 16, color: theme.colors.success }} />
                        <Typography variant="body2" sx={{ color: theme.colors.text.tertiary }}>
                          Verified Seller
                        </Typography>
                      </Box>
                    </Box>
                    {product.vendor._id && (
                      <Button
                        variant="outlined"
                        onClick={() => navigate(`/vendor/${product.vendor._id}`)}
                        sx={{ 
                          color: theme.colors.accent[500], 
                          borderColor: theme.colors.accent[500],
                          fontWeight: 600,
                          '&:hover': {
                            borderColor: theme.colors.accent[600],
                            backgroundColor: theme.colors.accent[50] || theme.colors.primary[50],
                          }
                        }}
                      >
                        View Store
                      </Button>
                    )}
                  </Box>
                </CardContent>
              </Card>
            )}

            {/* Trust Indicators */}
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <Box sx={{ 
                  textAlign: 'center', 
                  p: 2, 
                  backgroundColor: theme.colors.background.white,
                  borderRadius: theme.borderRadius.md,
                }}>
                  <SecurityIcon sx={{ fontSize: 40, color: theme.colors.success, mb: 1 }} />
                  <Typography variant="body2" sx={{ fontWeight: 500, color: theme.colors.text.dark }}>
                    Secure Payment
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box sx={{ 
                  textAlign: 'center', 
                  p: 2, 
                  backgroundColor: theme.colors.background.white,
                  borderRadius: theme.borderRadius.md,
                }}>
                  <ShippingIcon sx={{ fontSize: 40, color: theme.colors.success, mb: 1 }} />
                  <Typography variant="body2" sx={{ fontWeight: 500, color: theme.colors.text.dark }}>
                    Fast Shipping
                  </Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box sx={{ 
                  textAlign: 'center', 
                  p: 2, 
                  backgroundColor: theme.colors.background.white,
                  borderRadius: theme.borderRadius.md,
                }}>
                  <VerifiedIcon sx={{ fontSize: 40, color: theme.colors.success, mb: 1 }} />
                  <Typography variant="body2" sx={{ fontWeight: 500, color: theme.colors.text.dark }}>
                    Quality Guarantee
                  </Typography>
                </Box>
              </Grid>
            </Grid>
          </Box>
        </Grid>
      </Grid>

      {/* Product Details Tabs */}
      <Box sx={{ mt: 6 }}>
        <Card sx={{ backgroundColor: theme.colors.background.white }}>
          <Tabs
            value={activeTab}
            onChange={handleTabChange}
            sx={{
              borderBottom: `1px solid ${theme.colors.primary[300]}`,
              px: 2,
              '& .MuiTab-root': {
                color: theme.colors.text.tertiary,
                fontWeight: 500,
                '&.Mui-selected': { 
                  color: theme.colors.accent[600],
                  fontWeight: 600,
                }
              },
              '& .MuiTabs-indicator': { 
                backgroundColor: theme.colors.accent[500],
                height: 3,
              }
            }}
          >
            <Tab label="Full Description" />
            <Tab label="Specifications" />
            <Tab label="Shipping & Returns" />
          </Tabs>

          <CardContent sx={{ p: 4 }}>
            {activeTab === 0 && (
              <Box>
                <Typography variant="h6" sx={{ mb: 2, fontWeight: 600, color: theme.colors.text.dark }}>
                  Detailed Product Information
                </Typography>
                <Typography variant="body1" sx={{ color: theme.colors.text.tertiary, lineHeight: 1.8, mb: 2 }}>
                  {product.description || 'This high-quality product offers excellent performance and reliability. Crafted with premium materials and attention to detail, it provides outstanding value for your investment. Perfect for both professional and personal use, this item meets the highest standards of quality and functionality.'}
                </Typography>
                {product.color && (
                  <Typography variant="body1" sx={{ color: theme.colors.text.tertiary, lineHeight: 1.8, mb: 2 }}>
                    <strong>Color:</strong> {product.color}
                  </Typography>
                )}
                {product.condition && (
                  <Typography variant="body1" sx={{ color: theme.colors.text.tertiary, lineHeight: 1.8 }}>
                    <strong>Condition:</strong> {product.condition}
                  </Typography>
                )}
              </Box>
            )}

            {activeTab === 1 && (
              <Box>
                <Typography variant="h6" sx={{ mb: 3, fontWeight: 600, color: theme.colors.text.dark }}>
                  Product Specifications
                </Typography>
                <Grid container spacing={2}>
                  <Grid item xs={6} sm={4}>
                    <Typography variant="body2" sx={{ color: theme.colors.text.tertiary, mb: 0.5 }}>
                      Category
                    </Typography>
                    <Typography variant="body1" sx={{ fontWeight: 500, color: theme.colors.text.dark }}>
                      {product.category || 'General'}
                    </Typography>
                  </Grid>
                  {product.condition && (
                    <Grid item xs={6} sm={4}>
                      <Typography variant="body2" sx={{ color: theme.colors.text.tertiary, mb: 0.5 }}>
                        Condition
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 500, color: theme.colors.text.dark }}>
                        {product.condition}
                      </Typography>
                    </Grid>
                  )}
                  {product.color && (
                    <Grid item xs={6} sm={4}>
                      <Typography variant="body2" sx={{ color: theme.colors.text.tertiary, mb: 0.5 }}>
                        Color
                      </Typography>
                      <Typography variant="body1" sx={{ fontWeight: 500, color: theme.colors.text.dark }}>
                        {product.color}
                      </Typography>
                    </Grid>
                  )}
                  <Grid item xs={6} sm={4}>
                    <Typography variant="body2" sx={{ color: theme.colors.text.tertiary, mb: 0.5 }}>
                      Stock
                    </Typography>
                    <Typography variant="body1" sx={{ fontWeight: 500, color: theme.colors.text.dark }}>
                      {product.stock || 0} units
                    </Typography>
                  </Grid>
                  <Grid item xs={6} sm={4}>
                    <Typography variant="body2" sx={{ color: theme.colors.text.tertiary, mb: 0.5 }}>
                      SKU
                    </Typography>
                    <Typography variant="body1" sx={{ fontWeight: 500, color: theme.colors.text.dark }}>
                      {product._id?.slice(-8) || 'N/A'}
                    </Typography>
                  </Grid>
                </Grid>
              </Box>
            )}

            {activeTab === 2 && (
              <Box>
                <Typography variant="h6" sx={{ mb: 3, fontWeight: 600, color: theme.colors.text.dark }}>
                  Shipping & Returns Policy
                </Typography>
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, color: theme.colors.text.dark, mb: 1 }}>
                    Shipping
                  </Typography>
                  <Typography variant="body1" sx={{ color: theme.colors.text.tertiary, lineHeight: 1.7 }}>
                    • Free shipping on orders over R500<br />
                    • Standard delivery: 3-7 business days<br />
                    • Express delivery available at checkout
                  </Typography>
                </Box>
                <Box sx={{ mb: 3 }}>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, color: theme.colors.text.dark, mb: 1 }}>
                    Returns
                  </Typography>
                  <Typography variant="body1" sx={{ color: theme.colors.text.tertiary, lineHeight: 1.7 }}>
                    • 30-day return policy<br />
                    • Items must be in original condition<br />
                    • Contact seller to initiate return
                  </Typography>
                </Box>
                <Box>
                  <Typography variant="subtitle1" sx={{ fontWeight: 600, color: theme.colors.text.dark, mb: 1 }}>
                    Warranty
                  </Typography>
                  <Typography variant="body1" sx={{ color: theme.colors.text.tertiary, lineHeight: 1.7 }}>
                    Manufacturer warranty applies. Contact the seller for specific warranty details and terms.
                  </Typography>
                </Box>
              </Box>
            )}
          </CardContent>
        </Card>
      </Box>
      
      {/* Notification Snackbar */}
      <Snackbar
        open={snackbar.open}
        autoHideDuration={3000}
        onClose={() => setSnackbar({ ...snackbar, open: false })}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert 
          onClose={() => setSnackbar({ ...snackbar, open: false })} 
          severity={snackbar.severity}
          sx={{ width: '100%' }}
        >
          {snackbar.message}
        </Alert>
      </Snackbar>
    </Container>
  );
};

export default ProductPage;
