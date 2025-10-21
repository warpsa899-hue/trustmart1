import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  CardMedia,
  IconButton,
  Button,
  Divider,
  Alert,
  CircularProgress,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Paper,
  Chip,
} from '@mui/material';
import {
  Add as AddIcon,
  Remove as RemoveIcon,
  Delete as DeleteIcon,
  ShoppingCart as CartIcon,
  ArrowBack as BackIcon,
  Payment as PaymentIcon,
} from '@mui/icons-material';

import { fetchCart, removeFromCart, updateQuantity } from '../store/cartSlice';

const CartPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const { items, total, isLoading, error } = useSelector(state => state.cart);
  const { isAuthenticated } = useSelector(state => state.auth);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    dispatch(fetchCart());
  }, [isAuthenticated, navigate, dispatch]);

  const handleQuantityChange = (productId, newQuantity) => {
    if (newQuantity <= 0) {
      handleRemoveItem(productId);
    } else {
      dispatch(updateQuantity({ productId, quantity: newQuantity }));
      // Refresh cart to ensure UI is in sync with backend
      setTimeout(() => dispatch(fetchCart()), 300);
    }
  };

  const handleRemoveItem = (productId) => {
    // Ensure we have a valid productId before dispatching
    if (productId) {
      dispatch(removeFromCart(productId))
        .unwrap()
        .catch(error => {
          console.error('Failed to remove item:', error);
          // Refresh cart to ensure UI is in sync with backend
          dispatch(fetchCart());
        });
    }
  };

  const handleCheckout = () => {
    navigate('/checkout');
  };

  const handleContinueShopping = () => {
    navigate('/');
  };

  if (!isAuthenticated) {
    return null; // Will redirect
  }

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
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      </Container>
    );
  }

  if (!items || items.length === 0) {
    return (
      <Container maxWidth="xl" sx={{ py: 4 }}>
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CartIcon sx={{ fontSize: 80, color: 'rgba(255,255,255,0.3)', mb: 2 }} />
          <Typography variant="h4" sx={{ color: 'white', mb: 2 }}>
            Your cart is empty
          </Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)', mb: 4 }}>
            Add some products to your cart to get started
          </Typography>
          <Button
            variant="contained"
            size="large"
            onClick={handleContinueShopping}
            sx={{
              backgroundColor: '#ff6f00',
              '&:hover': { backgroundColor: '#e65100' },
            }}
          >
            Continue Shopping
          </Button>
        </Box>
      </Container>
    );
  }

  // Calculate totals (no tax or shipping fees)
  const subtotal = items.reduce((sum, item) => sum + (parseFloat(item.price || 0) * parseInt(item.quantity || 1)), 0);
  const shipping = 0; // Free shipping always
  const tax = 0; // No tax
  const finalTotal = subtotal; // Total is just the subtotal
  
  // Import the formatCurrency function from our utility
  const formatPrice = (price) => {
    if (typeof price !== 'number' || isNaN(price)) return 'R0.00';
    return `R${price.toFixed(2)}`;
  };

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Button
          startIcon={<BackIcon />}
          onClick={handleContinueShopping}
          sx={{ color: 'rgba(255,255,255,0.7)', mb: 2 }}
        >
          Continue Shopping
        </Button>
        <Typography variant="h4" sx={{ color: 'white', mb: 1, fontWeight: 'bold' }}>
            Shopping Cart
          </Typography>
          <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)' }}>
            {items.length} {items.length === 1 ? 'item' : 'items'} in your cart
          </Typography>
      </Box>

      <Grid container spacing={4}>
        {/* Cart Items */}
        <Grid item xs={12} lg={8}>
          <TableContainer component={Paper} sx={{ backgroundColor: '#2d3748' }}>
            <Table>
              <TableHead>
                <TableRow>
                  <TableCell sx={{ color: '#9CA3AF', fontWeight: 'bold', fontSize: '16px' }}>Product</TableCell>
                  <TableCell align="center" sx={{ color: '#9CA3AF', fontWeight: 'bold', fontSize: '16px' }}>Price</TableCell>
                  <TableCell align="center" sx={{ color: '#9CA3AF', fontWeight: 'bold', fontSize: '16px' }}>Quantity</TableCell>
                  <TableCell align="center" sx={{ color: '#9CA3AF', fontWeight: 'bold', fontSize: '16px' }}>Total</TableCell>
                  <TableCell align="center" sx={{ color: '#9CA3AF', fontWeight: 'bold', fontSize: '16px' }}>Actions</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {items.map((item) => (
                  <TableRow key={item.productId || item._id}>
                    <TableCell>
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                        <Box
                          sx={{
                            width: 80,
                            height: 80,
                            backgroundColor: '#4a5568',
                            borderRadius: 1,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {item.image ? (
                            <img
                              src={item.image}
                              alt={item.name}
                              style={{
                                width: '100%',
                                height: '100%',
                                objectFit: 'cover',
                                borderRadius: 4
                              }}
                            />
                          ) : (
                            <Typography variant="body2" sx={{ color: 'white' }}>
                              No Image
                            </Typography>
                          )}
                        </Box>
                        <Box>
                          <Typography variant="subtitle1" sx={{ color: '#9CA3AF', fontWeight: 'bold', fontSize: '16px' }}>
                            {item.name || 'Product Name'}
                          </Typography>
                          <Typography variant="body2" sx={{ color: '#9CA3AF', fontSize: '14px' }}>
                            SKU: {item.sku || 'N/A'}
                          </Typography>
                          {item.category && (
                            <Chip
                              label={item.category}
                              size="small"
                              sx={{ mt: 1, backgroundColor: '#ff6f00', color: 'white' }}
                            />
                          )}
                        </Box>
                      </Box>
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body1" sx={{ color: '#ff6f00', fontWeight: 'bold' }}>
                        {formatPrice(parseFloat(item.price || 0))}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                        <IconButton
                          size="small"
                          onClick={() => handleQuantityChange(item.productId || item._id, item.quantity - 1)}
                          sx={{ color: 'white', backgroundColor: '#4a5568' }}
                        >
                          <RemoveIcon />
                        </IconButton>
                        <Typography
                          variant="body1"
                          sx={{ color: '#9CA3AF', fontSize: '16px', minWidth: 40, textAlign: 'center' }}
                        >
                          {item.quantity || 1}
                        </Typography>
                        <IconButton
                          size="small"
                          onClick={() => handleQuantityChange(item.productId || item._id, item.quantity + 1)}
                          sx={{ color: 'white', backgroundColor: '#4a5568' }}
                        >
                          <AddIcon />
                        </IconButton>
                      </Box>
                    </TableCell>
                    <TableCell align="center">
                      <Typography variant="body1" sx={{ color: '#9CA3AF', fontWeight: 'bold', fontSize: '16px' }}>
                        {formatPrice((parseFloat(item.price || 0) * parseInt(item.quantity || 1)))}
                      </Typography>
                    </TableCell>
                    <TableCell align="center">
                  <IconButton
                    onClick={() => handleRemoveItem(item.productId || item._id)}
                    sx={{ color: '#f44336' }}
                    aria-label="Delete item"
                  >
                    <DeleteIcon />
                  </IconButton>
                </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Grid>

        {/* Order Summary */}
        <Grid item xs={12} lg={4}>
          <Card sx={{ backgroundColor: '#2d3748', color: 'white', position: 'sticky', top: 24 }}>
            <CardContent>
              <Typography variant="h6" sx={{ mb: 3, fontWeight: 'bold', color: '#9CA3AF', fontSize: '18px' }}>
                Order Summary
              </Typography>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="body1" sx={{ color: '#9CA3AF', fontSize: '16px' }}>Subtotal</Typography>
                <Typography variant="body1" sx={{ color: '#9CA3AF', fontSize: '16px' }}>{formatPrice(subtotal)}</Typography>
              </Box>

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                <Typography variant="body1" sx={{ color: '#9CA3AF', fontSize: '16px' }}>Shipping</Typography>
                <Typography variant="body1" sx={{ color: '#4caf50', fontSize: '16px' }}>FREE</Typography>
              </Box>

              <Divider sx={{ my: 2, backgroundColor: 'rgba(255,255,255,0.1)' }} />

              <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 3 }}>
                <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#9CA3AF', fontSize: '18px' }}>
                  Total
                </Typography>
                <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#ff6f00', fontSize: '18px' }}>
                  {formatPrice(finalTotal)}
                </Typography>
              </Box>

              <Button
                variant="contained"
                fullWidth
                size="large"
                startIcon={<PaymentIcon />}
                onClick={handleCheckout}
                sx={{
                  backgroundColor: '#ff6f00',
                  '&:hover': { backgroundColor: '#e65100' },
                  py: 1.5,
                  mb: 2
                }}
              >
                Proceed to Checkout
              </Button>

              <Button
                variant="outlined"
                fullWidth
                onClick={handleContinueShopping}
                sx={{
                  borderColor: 'rgba(255,255,255,0.3)',
                  color: 'white',
                  '&:hover': {
                    borderColor: 'rgba(255,255,255,0.5)',
                    backgroundColor: 'rgba(255,255,255,0.05)'
                  }
                }}
              >
                Continue Shopping
              </Button>

              {/* Security Features */}
              <Box sx={{ mt: 3, pt: 2, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)', textAlign: 'center' }}>
                  🔒 Secure Checkout • 🚚 Fast Shipping • 💳 Multiple Payment Options
                </Typography>
              </Box>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Container>
  );
};

export default CartPage;
