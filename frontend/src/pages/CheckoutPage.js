import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { useForm } from 'react-hook-form';
import {
  Container,
  Typography,
  Box,
  Grid,
  Card,
  CardContent,
  TextField,
  Button,
  FormControl,
  FormControlLabel,
  RadioGroup,
  Radio,
  Divider,
  Alert,
  CircularProgress,
  Stepper,
  Step,
  StepLabel,
  List,
  ListItem,
  ListItemText,
  Paper,
  Accordion,
  AccordionSummary,
  AccordionDetails,
} from '@mui/material';
import {
  ExpandMore as ExpandMoreIcon,
  LocalShipping as ShippingIcon,
  Payment as PaymentIcon,
  ShoppingCart as CartIcon,
  Lock as LockIcon,
  CreditCard as CreditCardIcon,
  AccountBalance as BankIcon,
  ArrowBack as ArrowBackIcon,
} from '@mui/icons-material';
import { PayPalButtons, PayPalScriptProvider } from '@paypal/react-paypal-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import axios from '../api/axios';

import { createOrder, setShippingAddress, setPaymentMethod } from '../store/orderSlice';
import { clearCart } from '../store/cartSlice';

// Initialize Stripe
const stripePromise = loadStripe(process.env.REACT_APP_STRIPE_PUBLIC_KEY || 'pk_test_...');

const CheckoutPage = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  
  const { items } = useSelector(state => state.cart);
  const { isAuthenticated, user } = useSelector(state => state.auth);
  const { checkout } = useSelector(state => state.orders);
  
  const [activeStep, setActiveStep] = useState(0);
  const [paymentMethod, setPaymentMethodState] = useState('paypal');
  const [isProcessing, setIsProcessing] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState(false);
  const [paystackReference, setPaystackReference] = useState('');

  const { register, handleSubmit, formState: { errors }, watch, setValue } = useForm({
    defaultValues: checkout.shippingAddress || {}
  });

  const steps = ['Shipping Address', 'Payment Method', 'Review Order'];

  // Calculate totals
  const subtotal = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const shipping = subtotal > 50 ? 0 : 9.99;
  const tax = subtotal * 0.08;
  const total = subtotal + shipping + tax;

  useEffect(() => {
    if (!isAuthenticated || !items.length) {
      navigate('/cart');
    }
  }, [isAuthenticated, items, navigate]);

  const handleNext = () => {
    setActiveStep(activeStep + 1);
  };

  const handleBack = () => {
    setActiveStep(activeStep - 1);
  };

  const handleShippingSubmit = (data) => {
    dispatch(setShippingAddress(data));
    handleNext();
  };

  const handlePaymentMethodChange = (method) => {
    setPaymentMethodState(method);
    dispatch(setPaymentMethod(method));
  };

  const handlePlaceOrder = async (paymentData) => {
    setIsProcessing(true);
    try {
      const orderData = {
        items,
        shippingAddress: checkout.shippingAddress,
        paymentMethod,
        paymentData,
        subtotal,
        shipping,
        tax,
        total,
        escrowEnabled: true // Enable escrow for all orders
      };

      await dispatch(createOrder(orderData)).unwrap();
      dispatch(clearCart());
      setOrderSuccess(true);
      handleNext();
    } catch (error) {
      console.error('Order failed:', error);
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isAuthenticated || !items.length) {
    return null;
  }

  const renderShippingForm = () => (
    <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
      <CardContent>
        <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center' }}>
          <ShippingIcon sx={{ mr: 1 }} />
          Shipping Address
        </Typography>
        
        <form onSubmit={handleSubmit(handleShippingSubmit)}>
          <Grid container spacing={3}>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="First Name"
                {...register('firstName', { required: 'First name is required' })}
                error={!!errors.firstName}
                helperText={errors.firstName?.message}
                sx={{ '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' } }}
                InputProps={{ style: { color: 'white' } }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Last Name"
                {...register('lastName', { required: 'Last name is required' })}
                error={!!errors.lastName}
                helperText={errors.lastName?.message}
                sx={{ '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' } }}
                InputProps={{ style: { color: 'white' } }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Address Line 1"
                {...register('address1', { required: 'Address is required' })}
                error={!!errors.address1}
                helperText={errors.address1?.message}
                sx={{ '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' } }}
                InputProps={{ style: { color: 'white' } }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Address Line 2 (Optional)"
                {...register('address2')}
                sx={{ '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' } }}
                InputProps={{ style: { color: 'white' } }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="City"
                {...register('city', { required: 'City is required' })}
                error={!!errors.city}
                helperText={errors.city?.message}
                sx={{ '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' } }}
                InputProps={{ style: { color: 'white' } }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="State/Province"
                {...register('state', { required: 'State is required' })}
                error={!!errors.state}
                helperText={errors.state?.message}
                sx={{ '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' } }}
                InputProps={{ style: { color: 'white' } }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Postal Code"
                {...register('postalCode', { required: 'Postal code is required' })}
                error={!!errors.postalCode}
                helperText={errors.postalCode?.message}
                sx={{ '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' } }}
                InputProps={{ style: { color: 'white' } }}
              />
            </Grid>
            <Grid item xs={12} sm={6}>
              <TextField
                fullWidth
                label="Country"
                {...register('country')}
                defaultValue="South Africa"
                sx={{ '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' } }}
                InputProps={{ style: { color: 'white' } }}
              />
            </Grid>
            <Grid item xs={12}>
              <TextField
                fullWidth
                label="Phone Number"
                {...register('phone', { required: 'Phone number is required' })}
                error={!!errors.phone}
                helperText={errors.phone?.message}
                sx={{ '& .MuiInputLabel-root': { color: 'rgba(255,255,255,0.7)' } }}
                InputProps={{ style: { color: 'white' } }}
              />
            </Grid>
          </Grid>
          
          <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 3 }}>
            <Button
              type="submit"
              variant="contained"
              sx={{ backgroundColor: '#ff6f00', '&:hover': { backgroundColor: '#e65100' } }}
            >
              Continue to Payment
            </Button>
          </Box>
        </form>
      </CardContent>
    </Card>
  );

  const CreditCardForm = () => {
    const stripe = useStripe();
    const elements = useElements();

    const handleCreditCardPayment = async () => {
      if (!stripe || !elements) return;

      const cardElement = elements.getElement(CardElement);
      const { error, paymentMethod } = await stripe.createPaymentMethod({
        type: 'card',
        card: cardElement,
      });

      if (error) {
        console.error('Payment error:', error);
      } else {
        handlePlaceOrder({ paymentMethodId: paymentMethod.id, type: 'credit_card' });
      }
    };

    return (
      <Box sx={{ mt: 2 }}>
        <Box sx={{ p: 2, backgroundColor: '#4a5568', borderRadius: 1, mb: 2 }}>
          <CardElement
            options={{
              style: {
                base: {
                  fontSize: '16px',
                  color: '#ffffff',
                  '::placeholder': {
                    color: '#aab7c4',
                  },
                },
              },
            }}
          />
        </Box>
        <Button
          fullWidth
          variant="contained"
          onClick={handleCreditCardPayment}
          disabled={!stripe || isProcessing}
          sx={{ backgroundColor: '#ff6f00', '&:hover': { backgroundColor: '#e65100' } }}
        >
          {isProcessing ? <CircularProgress size={24} /> : 'Pay with Credit Card'}
        </Button>
      </Box>
    );
  };

  const renderPaymentMethods = () => (
    <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
      <CardContent>
        <Typography variant="h6" sx={{ mb: 3, display: 'flex', alignItems: 'center' }}>
          <PaymentIcon sx={{ mr: 1 }} />
          Payment Method
        </Typography>

        <Alert severity="info" sx={{ mb: 3, backgroundColor: 'rgba(249, 115, 22, 0.1)', color: '#ff6f00', '& .MuiAlert-icon': { color: '#ff6f00' } }}>
          <LockIcon sx={{ mr: 1, fontSize: 16 }} />
          Escrow Protection: Your payment is held securely until you confirm delivery
        </Alert>

        <FormControl component="fieldset">
          <RadioGroup
            value={paymentMethod}
            onChange={(e) => handlePaymentMethodChange(e.target.value)}
          >
            <FormControlLabel
              value="paypal"
              control={<Radio sx={{ color: '#ff6f00' }} />}
              label={
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <Box sx={{ width: 40, height: 24, backgroundColor: '#718096', borderRadius: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', mr: 1 }}>
                    <Typography variant="caption" sx={{ color: 'white', fontWeight: 'bold' }}>
                      PP
                    </Typography>
                  </Box>
                  PayPal
                </Box>
              }
            />
            <FormControlLabel
              value="credit_card"
              control={<Radio sx={{ color: '#ff6f00' }} />}
              label={
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <CreditCardIcon sx={{ mr: 1, color: '#ff6f00' }} />
                  Credit/Debit Card
                </Box>
              }
            />
            <FormControlLabel
              value="eft"
              control={<Radio sx={{ color: '#ff6f00' }} />}
              label={
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <BankIcon sx={{ mr: 1, color: '#ff6f00' }} />
                  EFT (Bank Transfer)
                </Box>
              }
            />
            <FormControlLabel
              value="paystack"
              control={<Radio sx={{ color: '#ff6f00' }} />}
              label={
                <Box sx={{ display: 'flex', alignItems: 'center' }}>
                  <CreditCardIcon sx={{ mr: 1, color: '#ff6f00' }} />
                  Paystack
                </Box>
              }
            />
          </RadioGroup>
        </FormControl>

        {paymentMethod === 'paypal' && (
          <Box sx={{ mt: 3 }}>
            <PayPalButtons
              style={{ layout: 'vertical' }}
              createOrder={(data, actions) => {
                return actions.order.create({
                  purchase_units: [{
                    amount: {
                      value: total.toFixed(2),
                      currency_code: 'USD'
                    }
                  }]
                });
              }}
              onApprove={(data, actions) => {
                return actions.order.capture().then(details => {
                  handlePlaceOrder({
                    paypalOrderId: data.orderID,
                    paypalPaymentId: details.id,
                    type: 'paypal'
                  });
                });
              }}
            />
          </Box>
        )}

        {paymentMethod === 'credit_card' && <CreditCardForm />}

        {paymentMethod === 'eft' && (
          <Box sx={{ mt: 3 }}>
            <Alert severity="info" sx={{ mb: 2 }}>
              EFT instructions will be provided after order confirmation.
              Your order will be held until payment is received.
            </Alert>
            <Button
              fullWidth
              variant="contained"
              onClick={() => handlePlaceOrder({ type: 'eft' })}
              disabled={isProcessing}
              sx={{ backgroundColor: '#ff6f00', '&:hover': { backgroundColor: '#e65100' } }}
            >
              {isProcessing ? <CircularProgress size={24} /> : 'Place Order (EFT)'}
            </Button>
          </Box>
        )}
        
        {paymentMethod === 'paystack' && (
          <Box sx={{ mt: 3 }}>
            <Button
              fullWidth
              variant="contained"
              onClick={async () => {
                setIsProcessing(true);
                try {
                  const reference = `order_${Date.now()}`;
                  setPaystackReference(reference);
                  
                  const response = await axios.post('/paystack/initialize', {
                    amount: total,
                    email: user.email,
                    reference,
                    metadata: {
                      user_id: user._id,
                      items: items.map(item => item._id)
                    }
                  });
                  
                  if (response.data.status) {
                    // Redirect to Paystack checkout page
                    window.location.href = response.data.data.authorization_url;
                  } else {
                    throw new Error(response.data.message);
                  }
                } catch (error) {
                  console.error('Paystack error:', error);
                  alert('Payment initialization failed. Please try again.');
                } finally {
                  setIsProcessing(false);
                }
              }}
              disabled={isProcessing}
              sx={{ backgroundColor: '#ff6f00', '&:hover': { backgroundColor: '#e65100' } }}
            >
              {isProcessing ? <CircularProgress size={24} /> : 'Pay with Paystack'}
            </Button>
          </Box>
        )}

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 3 }}>
          <Button onClick={handleBack} sx={{ color: 'rgba(255,255,255,0.7)' }}>
            Back
          </Button>
          {paymentMethod !== 'paypal' && paymentMethod !== 'credit_card' && paymentMethod !== 'eft' && (
            <Button
              variant="contained"
              onClick={handleNext}
              sx={{ backgroundColor: '#ff6f00', '&:hover': { backgroundColor: '#e65100' } }}
            >
              Review Order
            </Button>
          )}
        </Box>
      </CardContent>
    </Card>
  );

  const renderOrderReview = () => (
    <Card sx={{ backgroundColor: '#2d3748', color: 'white' }}>
      <CardContent>
        <Typography variant="h6" sx={{ mb: 3 }}>
          Order Review
        </Typography>
        
        <Typography variant="subtitle1" sx={{ mb: 2, fontWeight: 'bold' }}>
          Items ({items.length})
        </Typography>
        
        <List>
          {items.map(item => (
            <ListItem key={item._id} sx={{ px: 0 }}>
              <ListItemText
                primary={item.name}
                secondary={`Quantity: ${item.quantity} × $${item.price.toFixed(2)}`}
                sx={{ color: 'white' }}
              />
              <Typography variant="body2" sx={{ color: '#ff6f00', fontWeight: 'bold' }}>
                ${(item.price * item.quantity).toFixed(2)}
              </Typography>
            </ListItem>
          ))}
        </List>

        <Divider sx={{ my: 2, backgroundColor: 'rgba(255,255,255,0.1)' }} />

        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography>Subtotal:</Typography>
          <Typography>${subtotal.toFixed(2)}</Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
          <Typography>Shipping:</Typography>
          <Typography>{shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`}</Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography>Tax:</Typography>
          <Typography>${tax.toFixed(2)}</Typography>
        </Box>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>Total:</Typography>
          <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#ff6f00' }}>
            ${total.toFixed(2)}
          </Typography>
        </Box>

        <Alert severity="success" sx={{ mb: 3, backgroundColor: 'rgba(76, 175, 80, 0.1)' }}>
          <Typography variant="body2">
            <strong>Escrow Protection Active:</strong> Your payment will be held securely until you confirm delivery. 
            The vendor receives 92% after confirmation, with 8% going to platform fees.
          </Typography>
        </Alert>

        <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
          <Button onClick={handleBack} sx={{ color: 'rgba(255,255,255,0.7)' }}>
            Back
          </Button>
        </Box>
      </CardContent>
    </Card>
  );

  const renderOrderSuccess = () => (
    <Card sx={{ backgroundColor: '#2d3748', color: 'white', textAlign: 'center' }}>
      <CardContent sx={{ py: 6 }}>
        <Typography variant="h4" sx={{ mb: 2, color: '#4caf50' }}>
          Order Placed Successfully! 🎉
        </Typography>
        <Typography variant="body1" sx={{ mb: 4 }}>
          Your order has been received and is being processed with escrow protection.
          You'll receive a confirmation email shortly.
        </Typography>
        <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
          <Button
            variant="contained"
            onClick={() => navigate('/orders')}
            sx={{ backgroundColor: '#ff6f00', '&:hover': { backgroundColor: '#e65100' } }}
          >
            View My Orders
          </Button>
          <Button
            variant="outlined"
            onClick={() => navigate('/')}
            sx={{ borderColor: 'white', color: 'white' }}
          >
            Continue Shopping
          </Button>
        </Box>
      </CardContent>
    </Card>
  );

  return (
    <Elements stripe={stripePromise}>
      <Container maxWidth="lg" sx={{ py: 4 }}>
        {activeStep === 0 && (
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate('/cart')}
            sx={{ 
              mb: 2, 
              color: 'white',
              '&:hover': { 
                backgroundColor: 'rgba(255,255,255,0.1)' 
              }
            }}
          >
            Back to Cart
          </Button>
        )}
        
        <Typography variant="h4" sx={{ color: 'white', mb: 4, textAlign: 'center' }}>
          Secure Checkout
        </Typography>

        <Stepper activeStep={activeStep} sx={{ mb: 4 }}>
          {steps.map((label) => (
            <Step key={label}>
              <StepLabel sx={{ '& .MuiStepLabel-label': { color: 'rgba(255,255,255,0.7)' } }}>
                {label}
              </StepLabel>
            </Step>
          ))}
        </Stepper>

        <Grid container spacing={4}>
          <Grid item xs={12} md={8}>
            {activeStep === 0 && renderShippingForm()}
            {activeStep === 1 && renderPaymentMethods()}
            {activeStep === 2 && renderOrderReview()}
            {activeStep === 3 && renderOrderSuccess()}
          </Grid>

          {activeStep < 3 && (
            <Grid item xs={12} md={4}>
              <Card sx={{ backgroundColor: '#2d3748', color: 'white', position: 'sticky', top: 24 }}>
                <CardContent>
                  <Typography variant="h6" sx={{ mb: 2 }}>
                    Order Summary
                  </Typography>
                  
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography>Items ({items.length}):</Typography>
                    <Typography>${subtotal.toFixed(2)}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 1 }}>
                    <Typography>Shipping:</Typography>
                    <Typography>{shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`}</Typography>
                  </Box>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                    <Typography>Tax:</Typography>
                    <Typography>${tax.toFixed(2)}</Typography>
                  </Box>
                  <Divider sx={{ backgroundColor: 'rgba(255,255,255,0.1)', mb: 2 }} />
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 2 }}>
                    <Typography variant="h6" sx={{ fontWeight: 'bold' }}>
                      Total:
                    </Typography>
                    <Typography variant="h6" sx={{ fontWeight: 'bold', color: '#ff6f00' }}>
                      ${total.toFixed(2)}
                    </Typography>
                  </Box>

                  <Box sx={{ mt: 3, p: 2, backgroundColor: 'rgba(76, 175, 80, 0.1)', borderRadius: 1 }}>
                    <Typography variant="body2" sx={{ color: '#4caf50', textAlign: 'center' }}>
                      🔐 Protected by Escrow System
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            </Grid>
          )}
        </Grid>
      </Container>
    </Elements>
  );
};

export default CheckoutPage;
