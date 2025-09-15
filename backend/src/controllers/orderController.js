// src/controllers/orderController.js
const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Cart = require('../models/Cart');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Vendor = require('../models/Vendor');

// Mock services for now (you can replace with real implementations)
const escrowService = {
  canReleaseEscrow: (order) => order.status === 'delivered',
  releaseEscrowFunds: async (order, session) => ({
    success: true,
    commission: order.total * 0.08,
    vendorAmount: order.total * 0.92,
  }),
  calculateEscrowBreakdown: (total, commissionRate = 0.08) => ({
    total,
    commission: total * commissionRate,
    vendorAmount: total * (1 - commissionRate),
  }),
};

const eventEmitter = {
  emitOrderCreated: (order) => console.log('Order created:', order.code),
  emitOrderStatusChanged: (order, oldStatus, newStatus) =>
    console.log('Status changed:', order.code, oldStatus, '->', newStatus),
  emitEscrowReleased: (order, release) => console.log('Escrow released:', order.code),
};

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
  try {
    const userId = req.user?.id;
    const { id } = req.params;

    if (!userId || !mongoose.isValidObjectId(userId) || !mongoose.isValidObjectId(id)) {
      return res.status(401).json({ message: 'Unauthorized or invalid order ID' });
    }

    const order = await Order.findOne({ _id: id, buyer: userId });
    if (!order) {
      return res.status(404).json({ message: 'Order not found or not authorized' });
    }

    if (order.status !== 'delivered') {
      return res.status(400).json({
        message: `Order must be in 'delivered' status to confirm delivery`,
      });
    }

    order.status = 'released';
    order.escrow.status = 'released';
    order.escrow.releasedAt = new Date();
    await order.save();

    res.json({
      message: 'Delivery confirmed and escrow released successfully',
      order,
    });
  } catch (err) {
    next(err);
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
exports.getOrder = async (req, res) =>
  res.status(404).json({ message: `Order ${req.params.id} not found (stub)` });
exports.createOrder = async (req, res) =>
  res.status(201).json({ message: 'Order created (stub)', order: req.body });
exports.updateOrderStatus = async (req, res) =>
  res.json({ message: `Order ${req.params.id} status updated (stub)` });
exports.confirmDelivery = async (req, res) =>
  res.json({ message: `Order ${req.params.id} delivery confirmed (stub)` });
exports.getEscrowDetails = async (req, res) =>
  res.json({ escrow: null, message: 'Escrow details (stub)' });
exports.getUserOrders = exports.listOrders;

console.log('OrderController exports:', Object.keys(exports));
