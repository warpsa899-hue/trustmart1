import React from 'react';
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
} from '@mui/material';
import {
  ShoppingCart as CartIcon,
  Favorite as FavoriteIcon,
  FavoriteBorder as FavoriteBorderIcon,
  Inventory as ProductIcon,
} from '@mui/icons-material';

import { addToCart } from '../store/cartSlice';
import { addToFavorites, removeFromFavorites } from '../store/productSlice';

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector(state => state.auth);
  const { favorites } = useSelector(state => state.products);

  const isFavorite = favorites.includes(product._id || product.id);

  const handleClick = () => {
    navigate(`/product/${product._id || product.id}`);
  };

  const handleAddToCart = (e) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    dispatch(addToCart({ productId: product._id || product.id, quantity: 1 }));
  };

  const handleToggleFavorite = (e) => {
    e.stopPropagation();
    const productId = product._id || product.id;
    if (isFavorite) {
      dispatch(removeFromFavorites(productId));
    } else {
      dispatch(addToFavorites(productId));
    }
  };

  // Mock data for demonstration
  const mockRating = Math.random() * 2 + 3;
  const mockReviewCount = Math.floor(Math.random() * 200) + 5;

  return (
    <Card 
      sx={{ 
        height: '100%',
        cursor: 'pointer',
        transition: 'all 0.3s ease',
        backgroundColor: '#1a237e',
        color: 'white',
        display: 'flex',
        flexDirection: 'column',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 8px 16px rgba(255, 111, 0, 0.2)',
          backgroundColor: '#283593',
        }
      }}
      onClick={handleClick}
    >
      <Box sx={{ position: 'relative' }}>
        <CardMedia
          component="div"
          sx={{
            height: 200,
            background: product.image 
              ? `url(${product.image})` 
              : `linear-gradient(135deg, #1a237e 0%, #3f51b5 100%)`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            display: product.image ? 'block' : 'flex',
            alignItems: product.image ? 'initial' : 'center',
            justifyContent: product.image ? 'initial' : 'center'
          }}
        >
          {!product.image && (
            <ProductIcon sx={{ fontSize: 60, color: 'rgba(255,255,255,0.7)' }} />
          )}
        </CardMedia>

        <IconButton
          sx={{
            position: 'absolute',
            top: 8,
            right: 8,
            backgroundColor: 'rgba(0,0,0,0.5)',
            color: isFavorite ? '#ff6f00' : 'white',
            '&:hover': {
              backgroundColor: 'rgba(0,0,0,0.7)',
            }
          }}
          onClick={handleToggleFavorite}
        >
          {isFavorite ? <FavoriteIcon /> : <FavoriteBorderIcon />}
        </IconButton>

        {product.category && (
          <Chip
            label={product.category}
            size="small"
            sx={{
              position: 'absolute',
              top: 8,
              left: 8,
              backgroundColor: 'rgba(255, 111, 0, 0.8)',
              color: 'white'
            }}
          />
        )}
      </Box>

      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
        <Typography variant="h6" component="h2" sx={{ mb: 1, fontWeight: 'bold' }}>
          {product.name || 'Unnamed Product'}
        </Typography>
        
        <Typography 
          variant="body2" 
          sx={{ 
            mb: 2, 
            color: 'rgba(255,255,255,0.8)',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            flexGrow: 1
          }}
        >
          {product.description || 'High-quality product with excellent features and reliable performance.'}
        </Typography>

        <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
          <Rating 
            value={mockRating} 
            precision={0.1} 
            readOnly 
            size="small"
            sx={{ 
              '& .MuiRating-iconFilled': {
                color: '#ff6f00'
              },
              '& .MuiRating-iconEmpty': {
                color: 'rgba(255,255,255,0.3)'
              }
            }}
          />
          <Typography variant="body2" sx={{ ml: 1, color: 'rgba(255,255,255,0.7)' }}>
            ({mockReviewCount})
          </Typography>
        </Box>

        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#ff6f00' }}>
            ${product.price?.toFixed(2) || '99.99'}
          </Typography>
          {product.stock !== undefined && (
            <Typography 
              variant="caption" 
              sx={{ 
                color: product.stock > 0 ? '#4caf50' : '#f44336',
                fontWeight: 'bold'
              }}
            >
              {product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}
            </Typography>
          )}
        </Box>

        <Button
          variant="contained"
          startIcon={<CartIcon />}
          onClick={handleAddToCart}
          disabled={product.stock === 0}
          sx={{
            backgroundColor: '#ff6f00',
            '&:hover': {
              backgroundColor: '#e65100',
            },
            '&:disabled': {
              backgroundColor: 'rgba(255,255,255,0.12)',
            }
          }}
          fullWidth
        >
          Add to Cart
        </Button>
      </CardContent>
    </Card>
  );
};

export default ProductCard;
