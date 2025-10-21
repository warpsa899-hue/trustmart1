import React, { useState } from 'react';
import { useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { PaystackButton } from 'react-paystack';
import { Box, Typography, Button, CircularProgress, Alert } from '@mui/material';
import axiosInstance from '../config/axios';

const PaystackPayment = ({ order, onSuccess, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { user } = useSelector((state) => state.auth);
  const navigate = useNavigate();

  const initializePayment = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await axiosInstance.post('/paystack/initialize', {
        orderId: order._id,
        email: user.email,
        amount: order.totalAmount
      });
      
      // Redirect to Paystack checkout page
      window.location.href = response.data.data.authorizationUrl;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to initialize payment');
      setLoading(false);
    }
  };

  // For direct integration using the PaystackButton component
  const componentProps = {
    email: user.email,
    amount: Math.round(order.totalAmount * 100), // Convert to kobo
    publicKey: 'pk_test_a569f15018363e2b2d82e7a0b81a5f650e754628',
    text: "Pay with Paystack",
    onSuccess: (response) => {
      // Verify the payment on the backend
      axiosInstance.get(`/paystack/verify/${response.reference}`)
        .then(() => {
          if (onSuccess) onSuccess(response);
          navigate(`/order-confirmation/${order._id}`);
        })
        .catch(err => {
          setError(err.response?.data?.message || 'Payment verification failed');
        });
    },
    onClose: () => {
      if (onClose) onClose();
    },
    metadata: {
      orderId: order._id,
      custom_fields: [
        {
          display_name: "Order ID",
          variable_name: "order_id",
          value: order._id
        }
      ]
    }
  };

  return (
    <Box sx={{ my: 2 }}>
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}
      
      <Typography variant="h6" sx={{ mb: 2 }}>
        Pay with Paystack (Secure Payment)
      </Typography>
      
      {loading ? (
        <CircularProgress size={24} />
      ) : (
        <>
          {/* Option 1: Redirect flow */}
          <Button
            variant="contained"
            color="primary"
            fullWidth
            onClick={initializePayment}
            sx={{ mb: 2 }}
          >
            Pay Now (Redirect)
          </Button>
          
          {/* Option 2: Direct integration */}
          <Box sx={{ mt: 2 }}>
            <PaystackButton
              {...componentProps}
              className="paystack-button"
            />
          </Box>
        </>
      )}
    </Box>
  );
};

export default PaystackPayment;