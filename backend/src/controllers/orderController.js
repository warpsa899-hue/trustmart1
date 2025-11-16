// src/controllers/orderController.js
const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Vendor = require('../models/Vendor');

// Import real services
const escrowService = require('../services/escrowService');
const eventEmitter = require('../services/eventEmitter');

// Helper functions
const calculateShippingFee = (items, shippingAddress) => {
  const totalWeight = items.reduce((sum, item) => sum + item.qty * 0.5, 0);
  const baseRate = 50;
  const weightRate = totalWeight * 10;

  const provinceRates = {
    gauteng: 1.0,
    'western cape': 1.2,
    'kwazulu-natal': 1.1,
    default: 1.3,
  };

  const multiplier = provinceRates[shippingAddress.state?.toLowerCase()] || provinceRates.default;
  return Math.round((baseRate + weightRate) * multiplier);
};

// Controller methods
exports.getUserOrders = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { page = 1, limit = 20, status } = req.query;

    const query = {};

    if (userRole === 'vendor') {
      const vendor = await Vendor.findOne({ owner: userId });
      if (vendor) {
        query.vendor = vendor._id;
      } else {
        return res.json({
          success: true,
          orders: [],
          pagination: { page: 1, limit: 20, total: 0, pages: 0 },
        });
      }
    } else {
      query.buyer = userId;
    }

    if (status) {
      query.status = status;
    }

    const pageNum = Math.max(parseInt(page), 1);
    const limitNum = Math.min(Math.max(parseInt(limit), 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [orders, total] = await Promise.all([
      Order.find(query)
        .populate('vendor', 'slug displayName')
        .populate('buyer', 'name email')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Order.countDocuments(query),
    ]);

    res.json({
      success: true,
      orders,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.getOrder = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;
    const { id } = req.params;

    if (!userId || !mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(id)) {
      return res.status(401).json({ message: 'Unauthorized or invalid order ID' });
    }

    const query = { _id: id };

    if (userRole === 'vendor') {
      const vendor = await Vendor.findOne({ owner: userId });
      if (vendor) {
        query.vendor = vendor._id;
      } else {
        return res.status(403).json({ message: 'Vendor profile not found' });
      }
    } else if (userRole !== 'admin') {
      query.buyer = userId;
    }

    const order = await Order.findOne(query)
      .populate('vendor', 'slug displayName logoUrl')
      .populate('buyer', 'name email')
      .populate('items.product', 'title images category price')
      .lean();

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    res.json({
      success: true,
      order,
    });
  } catch (err) {
    next(err);
  }
};

exports.createOrder = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const userId = req.user?.id;
    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { shippingAddress } = req.body;

    // Mock implementation for now
    const order = await Order.create({
      buyer: userId,
      vendor: new mongoose.Types.ObjectId(), // Mock vendor ID
      items: [
        {
          product: new mongoose.Types.ObjectId(), // Mock product ID
          title: 'Test Product',
          price: 100,
          qty: 1,
        },
      ],
      subtotal: 100,
      shippingFee: 50,
      total: 150,
      shippingAddress,
      status: 'paid_escrow',
    });

    const populatedOrder = await Order.findById(order._id)
      .populate('vendor', 'slug displayName')
      .populate('items.product', 'title images');

    res.status(201).json({
      message: 'Order created successfully',
      order: populatedOrder,
    });
  } catch (err) {
    next(err);
  }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const userId = req.user?.id;
    const userRole = req.user?.role;
    const { id } = req.params;
    const { status } = req.body;

    if (!userId || !mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(id)) {
      return res.status(401).json({ message: 'Unauthorized or invalid order ID' });
    }

    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Authorization check
    if (userRole === 'vendor') {
      const vendor = await Vendor.findOne({ owner: userId });
      if (!vendor || order.vendor.toString() !== vendor._id.toString()) {
        return res.status(403).json({ message: 'Not authorized to update this order' });
      }
    }

    order.status = status;
    await order.save();

    const updatedOrder = await Order.findById(id).populate('vendor', 'slug displayName');

    res.json({
      message: 'Order status updated successfully',
      order: updatedOrder,
    });
  } catch (err) {
    next(err);
  }
};

exports.confirmDelivery = async (req, res, next) => {
  const session = await mongoose.startSession();
  
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId || !mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(id)) {
      return res.status(401).json({ 
        success: false,
        message: 'Unauthorized or invalid order ID' 
      });
    }

    const order = await Order.findOne({ _id: id, buyer: userId })
      .populate('vendor', 'displayName')
      .populate('buyer', 'name email');
      
    if (!order) {
      return res.status(404).json({ 
        success: false,
        message: 'Order not found or not authorized' 
      });
    }

    // Check if order can have escrow released
    if (!escrowService.canReleaseEscrow(order)) {
      return res.status(400).json({
        success: false,
        message: `Order cannot have escrow released. Current status: ${order.status}, Escrow status: ${order.escrow?.status}, Payment status: ${order.paymentStatus}`,
        order: {
          status: order.status,
          escrowStatus: order.escrow?.status,
          paymentStatus: order.paymentStatus
        }
      });
    }

    // Use transaction for atomic operations
    await session.withTransaction(async () => {
      // Refresh order within transaction
      const freshOrder = await Order.findById(id).session(session);
      
      // Release escrow funds
      const escrowResult = await escrowService.releaseEscrowFunds(freshOrder, session);
      
      if (!escrowResult.success) {
        throw new Error('Failed to release escrow funds');
      }
    });
    
    // Get updated order after transaction
    const updatedOrder = await Order.findById(id)
      .populate('vendor', 'displayName')
      .populate('buyer', 'name email');
    
    res.json({
      success: true,
      message: 'Delivery confirmed and escrow released successfully',
      order: updatedOrder,
      escrowBreakdown: {
        vendorAmount: order.total * 0.92,
        commission: order.total * 0.08,
        total: order.total
      }
    });
  } catch (err) {
    console.error('Error confirming delivery:', err);
    res.status(500).json({ 
      success: false,
      message: 'Failed to confirm delivery and release escrow', 
      error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
    });
  } finally {
    await session.endSession();
  }
};

exports.getEscrowDetails = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;
    const { id } = req.params;

    if (!userId || !mongoose.isValidObjectId(id)) {
      return res.status(401).json({ message: 'Unauthorized or invalid order ID' });
    }

    const query = { _id: id };
    if (userRole !== 'admin') {
      if (userRole === 'vendor') {
        const vendor = await Vendor.findOne({ owner: userId });
        if (vendor) {
          query.vendor = vendor._id;
        } else {
          query.buyer = userId;
        }
      } else {
        query.buyer = userId;
      }
    }

    const order = await Order.findOne(query);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    const breakdown = escrowService.calculateEscrowBreakdown(
      order.total,
      order.escrow?.commissionRate || 0.08
    );

    res.json({
      orderId: order._id,
      orderCode: order.code,
      status: order.status,
      escrow: {
        ...order.escrow,
        breakdown,
        canRelease: escrowService.canReleaseEscrow(order),
      },
    });
  } catch (err) {
    next(err);
  }
};

// Minimal order controller stubs
exports.listOrders = async (req, res) => res.json({ orders: [], message: 'Orders list (stub)' });
// Confirm delivery and release escrow
exports.confirmDelivery = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId || !mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(id)) {
      return res.status(401).json({ message: 'Unauthorized or invalid order ID' });
    }

    // Find the order and verify it belongs to the user
    const order = await Order.findOne({ _id: id, buyer: userId });
    if (!order) {
      return res.status(404).json({ message: 'Order not found or you are not authorized to confirm this delivery' });
    }

    // Check if order is in a valid state for confirmation
    if (order.status !== 'delivered' && order.status !== 'shipped') {
      return res.status(400).json({ 
        message: 'Cannot confirm delivery for this order. Order must be in shipped or delivered status.',
        currentStatus: order.status
      });
    }

    // Release escrow funds
    try {
      const result = await escrowService.releaseEscrow(order._id);
      
      // Update order status
      order.status = 'completed';
      order.escrow.status = 'released';
      order.escrow.releasedAt = new Date();
      await order.save();

      // Emit event for notifications
      eventEmitter.emit('order.completed', { 
        orderId: order._id, 
        buyerId: order.buyer, 
        vendorId: order.vendor 
      });

      return res.json({
        success: true,
        message: 'Delivery confirmed and payment released to vendor',
        order: {
          _id: order._id,
          code: order.code,
          status: order.status,
          escrow: order.escrow
        },
        escrowResult: result
      });
    } catch (escrowError) {
      console.error('Error releasing escrow:', escrowError);
      return res.status(500).json({ 
        message: 'Error releasing escrow payment',
        error: escrowError.message
      });
    }
  } catch (err) {
    next(err);
  }
};

// Request refund/dispute
exports.requestRefund = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;
    const { reason, details } = req.body;

    if (!userId || !mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(id)) {
      return res.status(401).json({ message: 'Unauthorized or invalid order ID' });
    }

    if (!reason) {
      return res.status(400).json({ message: 'Reason for refund request is required' });
    }

    // Find the order and verify it belongs to the user
    const order = await Order.findOne({ _id: id, buyer: userId });
    if (!order) {
      return res.status(404).json({ message: 'Order not found or you are not authorized to request a refund' });
    }

    // Check if order is in a valid state for refund request
    if (order.status === 'completed' || order.status === 'refunded' || order.status === 'cancelled' || order.status === 'in_dispute') {
      return res.status(400).json({ 
        message: `Cannot request refund for this order. Current status: ${order.status}`,
        currentStatus: order.status
      });
    }

    // Update order status to in_dispute
    order.status = 'in_dispute';
    order.disputeInfo = {
      requestedBy: userId,
      reason,
      details,
      requestedAt: new Date(),
      status: 'pending'
    };
    await order.save();

    // Notify admin and vendor about dispute
    eventEmitter.emit('order.dispute', { 
      orderId: order._id, 
      buyerId: order.buyer, 
      vendorId: order.vendor,
      reason,
      details
    });

    return res.json({
      success: true,
      message: 'Refund request submitted successfully',
      order: {
        _id: order._id,
        code: order.code,
        status: order.status,
        disputeInfo: order.disputeInfo
      }
    });
  } catch (err) {
    next(err);
  }
};

// Get escrow details for an order
exports.getEscrowDetails = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId || !mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(id)) {
      return res.status(401).json({ message: 'Unauthorized or invalid order ID' });
    }

    // Find the order and verify it belongs to the user or vendor
    const order = await Order.findById(id);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if user is authorized (buyer, vendor owner, or admin)
    const vendor = await Vendor.findById(order.vendor);
    if (order.buyer.toString() !== userId && 
        (!vendor || vendor.owner.toString() !== userId) && 
        req.user.role !== 'admin') {
      return res.status(403).json({ message: 'You are not authorized to view this order\'s escrow details' });
    }

    // Get escrow details
    const escrowDetails = {
      status: order.escrow.status,
      total: order.total,
      commissionRate: order.escrow.commissionRate,
      commissionAmount: order.total * order.escrow.commissionRate,
      vendorAmount: order.total * (1 - order.escrow.commissionRate),
      releasedAt: order.escrow.releasedAt,
      orderStatus: order.status
    };

    return res.json({
      success: true,
      escrow: escrowDetails
    });
  } catch (err) {
    next(err);
  }
};

console.log('OrderController exports:', Object.keys(exports));
