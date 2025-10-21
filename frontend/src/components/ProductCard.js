import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Card,
  CardContent,
  CardMedia,
  Typography,
  Rating,
  Box,
  Chip,
  IconButton,
  Button,
  Tooltip,
  Snackbar,
  Alert,
} from '@mui/material';
import {
  ShoppingCart as CartIcon,
  Favorite as FavoriteIcon,
  FavoriteBorder as FavoriteBorderIcon,
  Inventory as ProductIcon,
} from '@mui/icons-material';

import { addToCart } from '../store/cartSlice';
import { addToFavorites, removeFromFavorites } from '../store/productSlice';
import { formatCurrency } from '../utils/currency';
import theme from '../theme/theme';

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector(state => state.auth);
  const { favorites } = useSelector(state => state.products);
  
  const [snackbar, setSnackbar] = useState({ open: false, message: '', severity: 'success' });

  const isFavorite = favorites.includes(product._id || product.id);

  const handleClick = () => {
    navigate(`/product/${product._id || product.id}`);
  };

  const handleAddToCart = async (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    try {
      await dispatch(addToCart({ productId: product._id || product.id, quantity: 1 })).unwrap();
      navigate('/cart');
    } catch (error) {
      setSnackbar({ open: true, message: error || 'Failed to add to cart', severity: 'error' });
    }
  };

  const handleToggleFavorite = (e) => {
    e.stopPropagation();
    const productId = product._id || product.id;
    if (isFavorite) {
      dispatch(removeFromFavorites(productId));
      setSnackbar({ open: true, message: 'Removed from favorites', severity: 'info' });
    } else {
      dispatch(addToFavorites(productId));
      setSnackbar({ open: true, message: 'Added to favorites!', severity: 'success' });
    }
  };

  // Mock data for demonstration
  const mockRating = Math.random() * 2 + 3;
  const mockReviewCount = Math.floor(Math.random() * 200) + 5;

  // Get first image from images array or use fallback
  const productImage = product.images && product.images.length > 0 
    ? product.images[0] 
    : product.image || null;

  return (
    <Card 
      sx={{ 
        height: '100%',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        backgroundColor: theme.colors.background.white,
        color: theme.colors.text.dark,
        display: 'flex',
        flexDirection: 'column',
        border: `1px solid ${theme.colors.primary[300]}`,
        borderRadius: theme.borderRadius.md,
        '&:hover': {
          transform: 'translateY(-3px)',
          boxShadow: `0 6px 20px rgba(0, 0, 0, 0.08)`,
          borderColor: theme.colors.accent[400],
        }
      }}
      onClick={handleClick}
    >
      <Box sx={{ position: 'relative', overflow: 'hidden', borderRadius: `${theme.borderRadius.md} ${theme.borderRadius.md} 0 0`, backgroundColor: '#ffffff' }}>
        {productImage ? (
          <CardMedia
            component="img"
            image={productImage}
            alt={product.name || 'Product'}
            sx={{
              height: 280,
              width: '100%',
              objectFit: 'contain',
              objectPosition: 'center',
              padding: '20px',
              backgroundColor: '#ffffff',
            }}
          />
        ) : (
          <Box
            sx={{
              height: 280,
              background: `linear-gradient(135deg, ${theme.colors.primary[200]} 0%, ${theme.colors.primary[100]} 100%)`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ProductIcon sx={{ fontSize: 80, color: theme.colors.primary[400] }} />
          </Box>
        )}

        <IconButton
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            padding: '5px',
            backgroundColor: 'rgba(255,255,255,0.95)',
            color: isFavorite ? theme.colors.error : theme.colors.primary[500],
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            '&:hover': {
              backgroundColor: 'white',
              transform: 'scale(1.1)',
            }
          }}
          onClick={handleToggleFavorite}
        >
          {isFavorite ? <FavoriteIcon sx={{ fontSize: '1rem' }} /> : <FavoriteBorderIcon sx={{ fontSize: '1rem' }} />}
        </IconButton>

        {product.category && (
          <Chip
            label={product.category}
            size="small"
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              backgroundColor: theme.colors.primary[700],
              color: 'white',
              fontWeight: 600,
              fontSize: '0.65rem',
              height: '20px',
              boxShadow: '0 2px 6px rgba(0,0,0,0.2)',
            }}
          />
        )}
      </Box>

      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', p: 1.5, pt: 1.5 }}>
        {/* Product Name */}
        <Typography 
          variant="subtitle2" 
          component="h2" 
          sx={{ 
            mb: 0.5, 
            fontWeight: 600,
            fontSize: '0.9rem',
            color: theme.colors.text.dark,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            minHeight: '2.2em',
            lineHeight: 1.2,
          }}
        >
          {product.name || product.title || 'Unnamed Product'}
        </Typography>

        {/* Product Details */}
        <Box sx={{ mb: 1, display: 'flex', flexWrap: 'wrap', gap: 0.5 }}>
          {/* Stock Status */}
          {product.stock !== undefined && (
            <Chip 
              label={product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
              size="small"
              sx={{
                backgroundColor: product.stock > 0 ? theme.colors.success : theme.colors.error,
                color: 'white',
                fontWeight: 600,
                fontSize: '0.65rem',
                height: '18px',
              }}
            />
          )}
          
          {/* Condition */}
          {product.condition && (
            <Chip 
              label={product.condition}
              size="small"
              sx={{
                backgroundColor: theme.colors.primary[200],
                color: theme.colors.text.dark,
                fontWeight: 500,
                fontSize: '0.65rem',
                height: '18px',
              }}
            />
          )}
        </Box>

        {/* Price and Add to Cart */}
        <Box sx={{ mt: 'auto' }}>
          <Typography 
            variant="h6" 
            sx={{ 
              fontWeight: 'bold', 
              fontSize: '1.15rem',
              color: theme.colors.accent[600],
              mb: 0.75
            }}
          >
            {formatCurrency(product.price || 0)}
          </Typography>

          <Button
            variant="contained"
            startIcon={<CartIcon sx={{ fontSize: '0.9rem' }} />}
            onClick={handleAddToCart}
            disabled={product.stock === 0}
            fullWidth
            sx={{
              backgroundColor: theme.colors.accent[500],
              color: 'white',
              py: 0.7,
              fontWeight: 600,
              fontSize: '0.8rem',
              textTransform: 'none',
              '&:hover': {
                backgroundColor: theme.colors.accent[600],
              },
              '&:disabled': {
                backgroundColor: theme.colors.primary[300],
                color: theme.colors.primary[600],
              }
            }}
          >
            {product.stock === 0 ? 'Out of Stock' : 'Add to Cart'}
          </Button>
        </Box>
      </CardContent>
      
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
    </Card>
  );
};

export default ProductCard;
