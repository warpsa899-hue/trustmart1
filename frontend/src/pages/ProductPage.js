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
  CardMedia,
  Rating,
  Button,
  IconButton,
  Chip,
  TextField,
  CircularProgress,
  Alert,
  Divider,
  Avatar,
  Tabs,
  Tab,
  List,
  ListItem,
  ListItemText,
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
} from '@mui/icons-material';

import { fetchProductById, addToFavorites, removeFromFavorites } from '../store/productSlice';
import { addToCart } from '../store/cartSlice';

const ProductPage = () => {
  const { productId } = useParams();
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const { currentProduct: product, isLoading, error, favorites } = useSelector(state => state.products);
  const { isAuthenticated } = useSelector(state => state.auth);
  
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [activeTab, setActiveTab] = useState(0);

  const isFavorite = favorites.includes(productId);
  
  // Mock data for demonstration
  const mockRating = Math.random() * 2 + 3;
  const mockReviewCount = Math.floor(Math.random() * 200) + 10;
  const mockImages = [
    null, // Use product image or default
    null,
    null
  ];
  const mockVendor = {
    name: 'Tech Store Pro',
    rating: 4.5,
    id: 'vendor123'
  };

  useEffect(() => {
    if (productId) {
      dispatch(fetchProductById(productId));
    }
  }, [productId, dispatch]);

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    dispatch(addToCart({ productId, quantity }));
  };

  const handleToggleFavorite = () => {
    if (isFavorite) {
      dispatch(removeFromFavorites(productId));
    } else {
      dispatch(addToFavorites(productId));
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

  if (!product) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Alert severity="info">Product not found</Alert>
      </Container>
    );
  }

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Grid container spacing={4}>
        {/* Product Images */}
        <Grid item xs={12} md={6}>
          <Card sx={{ backgroundColor: '#1a237e' }}>
            <CardMedia
              component="div"
              sx={{
                height: 400,
                background: product.image 
                  ? `url(${product.image})` 
                  : 'linear-gradient(135deg, #1a237e 0%, #3f51b5 100%)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                position: 'relative'
              }}
            >
              {!product.image && (
                <Box sx={{ color: 'white', textAlign: 'center' }}>
                  <Typography variant="h6">Product Image</Typography>
                </Box>
              )}
              <IconButton
                sx={{
                  position: 'absolute',
                  top: 16,
                  right: 16,
                  backgroundColor: 'rgba(0,0,0,0.5)',
                  color: 'white'
                }}
                onClick={() => {/* Share functionality */}}
              >
                <ShareIcon />
              </IconButton>
            </CardMedia>
            
            {/* Thumbnail images */}
            <Box sx={{ display: 'flex', gap: 1, p: 2 }}>
              {mockImages.map((_, index) => (
                <Card
                  key={index}
                  sx={{
                    width: 80,
                    height: 80,
                    cursor: 'pointer',
                    border: selectedImage === index ? '2px solid #ff6f00' : 'none',
                    backgroundColor: '#283593'
                  }}
                  onClick={() => setSelectedImage(index)}
                >
                  <CardMedia
                    component="div"
                    sx={{
                      height: '100%',
                      background: 'linear-gradient(135deg, #283593 0%, #3f51b5 100%)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center'
                    }}
                  >
                    <Typography variant="caption" sx={{ color: 'white' }}>
                      {index + 1}
                    </Typography>
                  </CardMedia>
                </Card>
              ))}
            </Box>
          </Card>
        </Grid>

        {/* Product Details */}
        <Grid item xs={12} md={6}>
          <Box sx={{ color: 'white' }}>
            {/* Product Title and Rating */}
            <Typography variant="h4" component="h1" sx={{ mb: 2, fontWeight: 'bold' }}>
              {product.name}
            </Typography>
            
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
              <Rating value={mockRating} precision={0.1} readOnly />
              <Typography variant="body2" sx={{ ml: 1, color: 'rgba(255,255,255,0.7)' }}>
                ({mockReviewCount} reviews)
              </Typography>
            </Box>

            {/* Category */}
            {product.category && (
              <Chip
                label={product.category}
                sx={{
                  backgroundColor: '#ff6f00',
                  color: 'white',
                  mb: 2
                }}
              />
            )}

            {/* Price */}
            <Typography variant="h3" sx={{ color: '#ff6f00', fontWeight: 'bold', mb: 2 }}>
              ${product.price?.toFixed(2) || '99.99'}
            </Typography>

            {/* Description */}
            <Typography variant="body1" sx={{ mb: 3, color: 'rgba(255,255,255,0.9)' }}>
              {product.description || 'High-quality product with excellent features and reliable performance. Perfect for your needs with great value for money.'}
            </Typography>

            {/* Stock Status */}
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 3 }}>
              <Typography
                variant="body1"
                sx={{
                  color: product.stock > 0 ? '#4caf50' : '#f44336',
                  fontWeight: 'bold'
                }}
              >
                {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              </Typography>
              {product.stock > 0 && product.stock <= 10 && (
                <Chip
                  label="Low Stock"
                  size="small"
                  sx={{ ml: 2, backgroundColor: '#ff9800', color: 'white' }}
                />
              )}
            </Box>

            {/* Quantity Selector and Add to Cart */}
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 3 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                <Typography variant="body1">Quantity:</Typography>
                <Box sx={{ display: 'flex', alignItems: 'center', backgroundColor: '#283593', borderRadius: 1 }}>
                  <IconButton
                    onClick={() => handleQuantityChange(-1)}
                    disabled={quantity <= 1}
                    sx={{ color: 'white' }}
                  >
                    <RemoveIcon />
                  </IconButton>
                  <Typography variant="h6" sx={{ px: 2, minWidth: 40, textAlign: 'center' }}>
                    {quantity}
                  </Typography>
                  <IconButton
                    onClick={() => handleQuantityChange(1)}
                    disabled={quantity >= (product.stock || 999)}
                    sx={{ color: 'white' }}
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
                  backgroundColor: '#ff6f00',
                  '&:hover': { backgroundColor: '#e65100' },
                  px: 4,
                  py: 1.5
                }}
              >
                Add to Cart
              </Button>

              <IconButton
                onClick={handleToggleFavorite}
                sx={{
                  color: isFavorite ? '#ff6f00' : 'rgba(255,255,255,0.7)',
                  '&:hover': { color: '#ff6f00' }
                }}
              >
                {isFavorite ? <FavoriteIcon /> : <FavoriteBorderIcon />}
              </IconButton>
            </Box>

            {/* Vendor Info */}
            <Card sx={{ backgroundColor: '#283593', color: 'white', mb: 3 }}>
              <CardContent>
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                  <Avatar sx={{ backgroundColor: '#ff6f00' }}>
                    <StoreIcon />
                  </Avatar>
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 'bold' }}>
                      {mockVendor.name}
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                      <Rating value={mockVendor.rating} size="small" readOnly />
                      <Typography variant="body2">Verified Seller</Typography>
                      <VerifiedIcon sx={{ fontSize: 16, color: '#4caf50' }} />
                    </Box>
                  </Box>
                  <Button
                    variant="outlined"
                    onClick={() => navigate(`/vendor/${mockVendor.id}`)}
                    sx={{ ml: 'auto', color: 'white', borderColor: 'white' }}
                  >
                    View Store
                  </Button>
                </Box>
              </CardContent>
            </Card>

            {/* Trust Indicators */}
            <Grid container spacing={2}>
              <Grid item xs={12} sm={4}>
                <Box sx={{ textAlign: 'center' }}>
                  <SecurityIcon sx={{ fontSize: 40, color: '#4caf50', mb: 1 }} />
                  <Typography variant="body2">Secure Payment</Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box sx={{ textAlign: 'center' }}>
                  <ShippingIcon sx={{ fontSize: 40, color: '#4caf50', mb: 1 }} />
                  <Typography variant="body2">Fast Shipping</Typography>
                </Box>
              </Grid>
              <Grid item xs={12} sm={4}>
                <Box sx={{ textAlign: 'center' }}>
                  <VerifiedIcon sx={{ fontSize: 40, color: '#4caf50', mb: 1 }} />
                  <Typography variant="body2">Quality Guarantee</Typography>
                </Box>
              </Grid>
            </Grid>
          </Box>
        </Grid>
      </Grid>

      {/* Product Details Tabs */}
      <Box sx={{ mt: 6 }}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          sx={{
            mb: 3,
            '& .MuiTab-root': {
              color: 'rgba(255,255,255,0.7)',
              '&.Mui-selected': { color: '#ff6f00' }
            },
            '& .MuiTabs-indicator': { backgroundColor: '#ff6f00' }
          }}
        >
          <Tab label="Description" />
          <Tab label="Specifications" />
          <Tab label="Reviews" />
          <Tab label="Shipping & Returns" />
        </Tabs>

        {activeTab === 0 && (
          <Card sx={{ backgroundColor: '#1a237e', color: 'white' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>Product Description</Typography>
              <Typography variant="body1">
                {product.description || 'This high-quality product offers excellent performance and reliability. Crafted with premium materials and attention to detail, it provides outstanding value for your investment. Perfect for both professional and personal use, this item meets the highest standards of quality and functionality.'}
              </Typography>
            </CardContent>
          </Card>
        )}

        {activeTab === 1 && (
          <Card sx={{ backgroundColor: '#1a237e', color: 'white' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>Specifications</Typography>
              <List>
                <ListItem>
                  <ListItemText primary="Brand" secondary={mockVendor.name} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Category" secondary={product.category || 'General'} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="SKU" secondary={product._id?.slice(-8) || 'N/A'} />
                </ListItem>
                <ListItem>
                  <ListItemText primary="Weight" secondary="TBD" />
                </ListItem>
              </List>
            </CardContent>
          </Card>
        )}

        {activeTab === 2 && (
          <Card sx={{ backgroundColor: '#1a237e', color: 'white' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>Customer Reviews</Typography>
              <Box sx={{ textAlign: 'center', py: 4 }}>
                <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                  Reviews system coming soon
                </Typography>
              </Box>
            </CardContent>
          </Card>
        )}

        {activeTab === 3 && (
          <Card sx={{ backgroundColor: '#1a237e', color: 'white' }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 2 }}>Shipping & Returns</Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>
                <strong>Shipping:</strong> Free shipping on orders over $50. Standard delivery takes 3-7 business days.
              </Typography>
              <Typography variant="body1" sx={{ mb: 2 }}>
                <strong>Returns:</strong> 30-day return policy. Items must be in original condition.
              </Typography>
              <Typography variant="body1">
                <strong>Warranty:</strong> Manufacturer warranty applies. Contact seller for details.
              </Typography>
            </CardContent>
          </Card>
        )}
      </Box>
    </Container>
  );
};

export default ProductPage;
