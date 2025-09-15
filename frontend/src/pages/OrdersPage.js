import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Container,
  Typography,
  Box,
  Card,
  CardContent,
  Button,
  Chip,
  Grid,
  List,
  ListItem,
  ListItemText,
  Divider,
  Alert,
  CircularProgress,
} from '@mui/material';
import {
  ShoppingBag as OrderIcon,
  CheckCircle as DeliveredIcon,
  LocalShipping as ShippingIcon,
  Payment as PaymentIcon,
  Security as EscrowIcon,
} from '@mui/icons-material';

import { fetchOrders, confirmDelivery } from '../store/orderSlice';

const OrdersPage = () => {
  const dispatch = useDispatch();
  const { list: orders, isLoading, error } = useSelector(state => state.orders);

  useEffect(() => {
    dispatch(fetchOrders());
  }, [dispatch]);

  const handleConfirmDelivery = (orderId) => {
    dispatch(confirmDelivery(orderId));
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return '#ff9800';
      case 'confirmed': return '#2196f3';
      case 'processing': return '#673ab7';
      case 'shipped': return '#3f51b5';
      case 'delivered': return '#4caf50';
      case 'cancelled': return '#f44336';
      default: return '#757575';
    }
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

  return (
    <Container maxWidth="xl" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Typography variant="h4" sx={{ color: 'white', mb: 1 }}>
          My Orders
        </Typography>
        <Typography variant="body1" sx={{ color: 'rgba(255,255,255,0.7)' }}>
          Track your orders and confirm deliveries
        </Typography>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}

      {orders.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <OrderIcon sx={{ fontSize: 80, color: 'rgba(255,255,255,0.3)', mb: 2 }} />
          <Typography variant="h6" sx={{ color: 'white', mb: 2 }}>
            No orders yet
          </Typography>
          <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.5)' }}>
            Your orders will appear here once you make a purchase
          </Typography>
        </Box>
      ) : (
        <Grid container spacing={3}>
          {orders.map((order) => (
            <Grid item xs={12} key={order._id}>
              <Card sx={{ backgroundColor: '#1a237e', color: 'white' }}>
                <CardContent>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 3 }}>
                    <Box>
                      <Typography variant="h6" sx={{ mb: 1 }}>
                        Order #{order._id?.slice(-8) || 'N/A'}
                      </Typography>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                        Placed on {new Date(order.createdAt || Date.now()).toLocaleDateString()}
                      </Typography>
                    </Box>
                    <Box sx={{ textAlign: 'right' }}>
                      <Chip
                        label={order.status || 'pending'}
                        sx={{
                          backgroundColor: getStatusColor(order.status),
                          color: 'white',
                          mb: 1
                        }}
                      />
                      <Typography variant="h6" sx={{ color: '#ff6f00', fontWeight: 'bold' }}>
                        ${order.total?.toFixed(2) || '0.00'}
                      </Typography>
                    </Box>
                  </Box>

                  {/* Escrow Status */}
                  <Alert 
                    severity="info" 
                    icon={<EscrowIcon />}
                    sx={{ 
                      mb: 3,
                      backgroundColor: 'rgba(33, 150, 243, 0.1)',
                      color: '#2196f3'
                    }}
                  >
                    <Typography variant="body2">
                      <strong>Escrow Protection:</strong> Your payment is held securely. 
                      {order.status === 'delivered' ? 
                        ' Payment has been released to vendors.' : 
                        ' Funds will be released after delivery confirmation.'
                      }
                    </Typography>
                  </Alert>

                  {/* Order Items */}
                  <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 'bold' }}>
                    Items ({order.items?.length || 0})
                  </Typography>
                  
                  <List>
                    {(order.items || []).map((item, index) => (
                      <ListItem key={index} sx={{ px: 0 }}>
                        <ListItemText
                          primary={item.name || 'Product'}
                          secondary={`Quantity: ${item.quantity || 1} × $${item.price?.toFixed(2) || '0.00'}`}
                          sx={{ color: 'white' }}
                        />
                        <Typography variant="body2" sx={{ color: '#ff6f00', fontWeight: 'bold' }}>
                          ${((item.price || 0) * (item.quantity || 1)).toFixed(2)}
                        </Typography>
                      </ListItem>
                    ))}
                  </List>

                  <Divider sx={{ my: 2, backgroundColor: 'rgba(255,255,255,0.1)' }} />

                  {/* Shipping Address */}
                  <Typography variant="subtitle1" sx={{ mb: 1, fontWeight: 'bold' }}>
                    Shipping Address
                  </Typography>
                  <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.8)', mb: 3 }}>
                    {order.shippingAddress ? 
                      `${order.shippingAddress.firstName} ${order.shippingAddress.lastName}, ${order.shippingAddress.address1}, ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postalCode}` :
                      'Address not available'
                    }
                  </Typography>

                  {/* Order Actions */}
                  <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
                    {order.status === 'shipped' && (
                      <Button
                        variant="contained"
                        startIcon={<DeliveredIcon />}
                        onClick={() => handleConfirmDelivery(order._id)}
                        sx={{
                          backgroundColor: '#4caf50',
                          '&:hover': { backgroundColor: '#388e3c' }
                        }}
                      >
                        Confirm Delivery
                      </Button>
                    )}
                    
                    {order.status === 'delivered' && (
                      <Alert 
                        severity="success" 
                        sx={{ 
                          backgroundColor: 'rgba(76, 175, 80, 0.1)',
                          color: '#4caf50'
                        }}
                      >
                        ✓ Delivery confirmed - Payment released to vendors (92%), Platform fee (8%)
                      </Alert>
                    )}

                    <Box sx={{ ml: 'auto', textAlign: 'right' }}>
                      <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                        Payment Method: {order.paymentMethod || 'N/A'}
                      </Typography>
                      {order.trackingNumber && (
                        <Typography variant="body2" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                          Tracking: {order.trackingNumber}
                        </Typography>
                      )}
                    </Box>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          ))}
        </Grid>
      )}
    </Container>
  );
};

export default OrdersPage;
