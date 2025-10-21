/**
 * Paystack Payment Controller
 * Handles payment requests and callbacks
 */

const { v4: uuidv4 } = require('uuid');
const mongoose = require('mongoose');
const paystackService = require('../services/paystackService');
const escrowService = require('../services/escrowService');
const eventEmitter = require('../services/eventEmitter');
const Order = require('../models/Order');
const User = require('../models/User');
const logger = require('../utils/logger');

/**
 * Initialize a payment transaction
 */
exports.initializePayment = async (req, res) => {
  try {
    const { orderId, email, amount } = req.body;
    
    if (!orderId || !email || !amount) {
      return res.status(400).json({ 
        success: false, 
        message: 'Order ID, email and amount are required' 
      });
    }

    // Generate a unique reference
    const reference = `TM-${uuidv4()}`;
    
    // Initialize transaction
    const paymentData = {
      email,
      amount: parseFloat(amount),
      reference,
      metadata: {
        orderId,
        userId: req.user.id,
        custom_fields: [
          {
            display_name: "Order ID",
            variable_name: "order_id",
            value: orderId
          }
        ]
      }
    };

    const response = await paystackService.initializeTransaction(paymentData);
    
    // Update order with payment reference
    await Order.findByIdAndUpdate(orderId, { 
      paymentReference: reference,
      paymentStatus: 'pending'
    });

    return res.status(200).json({
      success: true,
      message: 'Payment initialized',
      data: {
        authorizationUrl: response.data.authorization_url,
        reference: response.data.reference,
        accessCode: response.data.access_code
      }
    });
  } catch (error) {
    logger.error(`Payment initialization error: ${error.message}`);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Error initializing payment'
    });
  }
};

/**
 * Verify a payment transaction
 */
exports.verifyPayment = async (req, res) => {
  try {
    const { reference } = req.params;
    
    if (!reference) {
      return res.status(400).json({
        success: false,
        message: 'Transaction reference is required'
      });
    }

    const response = await paystackService.verifyTransaction(reference);
    
    if (response.data.status === 'success') {
      // Find order by payment reference
      const order = await Order.findOne({ paymentReference: reference });
      
      if (!order) {
        return res.status(404).json({
          success: false,
          message: 'Order not found'
        });
      }
      
      // Update order status
      order.paymentStatus = 'paid';
      order.status = 'processing';
      await order.save();
    }

    return res.status(200).json({
      success: true,
      message: 'Payment verified',
      data: response.data
    });
  } catch (error) {
    logger.error(`Payment verification error: ${error.message}`);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Error verifying payment'
    });
  }
};

/**
 * Handle Paystack webhook
 */
exports.handleWebhook = async (req, res) => {
  try {
    // Verify webhook signature (implement in production)
    const event = req.body;
    
    // Handle different event types
    switch (event.event) {
      case 'charge.success':
        await handleSuccessfulPayment(event.data);
        break;
      
      case 'transfer.success':
        await handleSuccessfulTransfer(event.data);
        break;
        
      default:
        logger.info(`Unhandled webhook event: ${event.event}`);
    }
    
    return res.status(200).send('Webhook received');
  } catch (error) {
    logger.error(`Webhook error: ${error.message}`);
    return res.status(500).send('Webhook error');
  }
};

/**
 * Handle successful payment
 */
async function handleSuccessfulPayment(data) {
  const session = await mongoose.startSession();
  
  try {
    const { reference, metadata, amount } = data;
    
    if (!metadata || !metadata.orderId) {
      logger.error('Order ID not found in payment metadata');
      return;
    }
    
    await session.withTransaction(async () => {
      // Get order with populated vendor info
      const order = await Order.findById(metadata.orderId)
        .populate('vendor', 'displayName')
        .populate('buyer', 'name email')
        .session(session);
        
      if (!order) {
        throw new Error('Order not found');
      }
      
      // Hold payment in escrow using our escrow service
      const paymentData = {
        reference,
        amount: amount / 100, // Convert from kobo to rand
        gateway: 'paystack'
      };
      
      const escrowResult = await escrowService.holdPaymentInEscrow(order, paymentData, session);
      
      if (escrowResult.success) {
        // Update order status
        order.status = 'paid_escrow';
        await order.save({ session });
        
        // Emit payment confirmed event
        eventEmitter.emit('payment:confirmed', {
          orderId: order._id,
          orderCode: order.code,
          buyer: order.buyer,
          vendor: order.vendor,
          amount: order.total,
          escrowBreakdown: escrowResult.breakdown
        });
        
        logger.info(`Order ${order.code} payment confirmed and held in escrow: R${order.total}`);
      } else {
        throw new Error('Failed to hold payment in escrow');
      }
    });
    
    await session.commitTransaction();
  } catch (error) {
    await session.abortTransaction();
    logger.error(`Error handling successful payment: ${error.message}`);
  } finally {
    await session.endSession();
  }
}

/**
 * Handle successful transfer (escrow release)
 */
async function handleSuccessfulTransfer(data) {
  try {
    const { reference, metadata } = data;
    
    if (!metadata || !metadata.orderId) {
      logger.error('Order ID not found in transfer metadata');
      return;
    }
    
    // Update order status
    const order = await Order.findById(metadata.orderId);
    if (order) {
      order.escrowStatus = 'released';
      await order.save();
      
      logger.info(`Order ${order._id} escrow released`);
    }
  } catch (error) {
    logger.error(`Error handling successful transfer: ${error.message}`);
  }
}

/**
 * Release escrow payment to vendor
 */
exports.releaseEscrow = async (req, res) => {
  try {
    const { orderId } = req.params;
    
    // Find order
    const order = await Order.findById(orderId)
      .populate('vendor', 'bankDetails');
    
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }
    
    if (order.paymentStatus !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Order payment not confirmed'
      });
    }
    
    if (order.escrowStatus === 'released') {
      return res.status(400).json({
        success: false,
        message: 'Escrow already released'
      });
    }
    
    // Create transfer recipient if not exists
    let recipientCode = order.vendor.paystackRecipientCode;
    
    if (!recipientCode) {
      const { bankDetails } = order.vendor;
      
      if (!bankDetails || !bankDetails.accountNumber || !bankDetails.bankCode) {
        return res.status(400).json({
          success: false,
          message: 'Vendor bank details not complete'
        });
      }
      
      const recipientData = {
        type: 'nuban',
        name: order.vendor.businessName || order.vendor.name,
        account_number: bankDetails.accountNumber,
        bank_code: bankDetails.bankCode,
        currency: 'ZAR'
      };
      
      const recipient = await paystackService.createTransferRecipient(recipientData);
      recipientCode = recipient.data.recipient_code;
      
      // Save recipient code to vendor
      order.vendor.paystackRecipientCode = recipientCode;
      await order.vendor.save();
    }
    
    // Initiate transfer
    const transferData = {
      source: 'balance',
      amount: order.totalAmount,
      recipient: recipientCode,
      reason: `Payment for order ${order._id}`,
      reference: `ESC-${uuidv4()}`,
      metadata: {
        orderId: order._id.toString()
      }
    };
    
    const transfer = await paystackService.initiateTransfer(transferData);
    
    // Update order
    order.escrowStatus = 'processing';
    order.escrowReference = transfer.data.reference;
    await order.save();
    
    return res.status(200).json({
      success: true,
      message: 'Escrow release initiated',
      data: transfer.data
    });
  } catch (error) {
    logger.error(`Escrow release error: ${error.message}`);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || 'Error releasing escrow'
    });
  }
};