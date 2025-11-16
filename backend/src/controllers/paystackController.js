const axios = require('axios');
const crypto = require('crypto');
const Order = require('../models/Order');
const User = require('../models/User');
const config = require('../config');

// Paystack secret key from environment variables
const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY || 'sk_test_yoursecretkey';

// Initialize payment
exports.initializePayment = async (req, res) => {
  try {
    const { amount, email, reference, metadata } = req.body;
    
    if (!amount || !email) {
      return res.status(400).json({ message: 'Amount and email are required' });
    }

    const response = await axios.post(
      'https://api.paystack.co/transaction/initialize',
      {
        amount: amount * 100, // Paystack expects amount in kobo (smallest currency unit)
        email,
        reference: reference || `order_${Date.now()}`,
        metadata
      },
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    return res.status(200).json(response.data);
  } catch (error) {
    console.error('Paystack initialization error:', error.response?.data || error.message);
    return res.status(500).json({ 
      message: 'Payment initialization failed',
      error: error.response?.data?.message || error.message
    });
  }
};

// Verify payment
exports.verifyPayment = async (req, res) => {
  try {
    const { reference } = req.params;
    
    if (!reference) {
      return res.status(400).json({ message: 'Reference is required' });
    }

    const response = await axios.get(
      `https://api.paystack.co/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    const { data } = response.data;
    
    // If payment is successful, update order status
    if (data.status === 'success') {
      // Extract order ID from metadata if available
      const orderId = data.metadata?.order_id;
      
      if (orderId) {
        const order = await Order.findById(orderId);
        if (order) {
          order.isPaid = true;
          order.paidAt = Date.now();
          order.paymentResult = {
            id: data.id,
            reference: data.reference,
            status: data.status,
            update_time: new Date().toISOString(),
            email_address: data.customer.email
          };
          
          await order.save();
        }
      }
    }

    return res.status(200).json(response.data);
  } catch (error) {
    console.error('Paystack verification error:', error.response?.data || error.message);
    return res.status(500).json({ 
      message: 'Payment verification failed',
      error: error.response?.data?.message || error.message
    });
  }
};

// Handle webhook
exports.handleWebhook = async (req, res) => {
  try {
    // Verify webhook signature
    const hash = crypto
      .createHmac('sha512', PAYSTACK_SECRET_KEY)
      .update(JSON.stringify(req.body))
      .digest('hex');
    
    if (hash !== req.headers['x-paystack-signature']) {
      return res.status(401).json({ message: 'Invalid signature' });
    }

    const event = req.body;
    
    // Handle different event types
    switch (event.event) {
      case 'charge.success':
        // Payment was successful
        const data = event.data;
        const reference = data.reference;
        const metadata = data.metadata || {};
        
        if (metadata.order_id) {
          const order = await Order.findById(metadata.order_id);
          if (order) {
            order.isPaid = true;
            order.paidAt = Date.now();
            order.paymentResult = {
              id: data.id,
              reference: reference,
              status: 'success',
              update_time: new Date().toISOString(),
              email_address: data.customer.email
            };
            
            await order.save();
          }
        }
        break;
        
      // Handle other event types as needed
      case 'transfer.success':
        // Handle successful transfer (payout)
        break;
        
      default:
        // Log unhandled event type
        console.log(`Unhandled Paystack event: ${event.event}`);
    }

    // Return 200 to acknowledge receipt of the webhook
    return res.status(200).json({ message: 'Webhook received' });
  } catch (error) {
    console.error('Paystack webhook error:', error);
    return res.status(500).json({ message: 'Webhook processing failed' });
  }
};