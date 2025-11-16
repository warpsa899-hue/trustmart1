// src/models/Order.js
const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true,
  },
  title: {
    type: String,
    required: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  qty: {
    type: Number,
    required: true,
    min: 1,
  },
});

const orderSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    buyer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
    },
    items: [orderItemSchema],
    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },
    shippingFee: {
      type: Number,
      required: true,
      min: 0,
    },
    total: {
      type: Number,
      required: true,
      min: 0,
    },
    status: {
      type: String,
      enum: ['pending', 'paid_escrow', 'shipped', 'delivered', 'completed', 'cancelled', 'in_dispute', 'refunded'],
      default: 'pending',
    },
    shippingAddress: {
      street: String,
      city: String,
      state: String,
      zipCode: String,
      country: String,
    },
    trackingNumber: String,
    notes: String,
    escrow: {
      status: {
        type: String,
        enum: ['held', 'released', 'refunded'],
        default: 'held',
      },
      commissionRate: {
        type: Number,
        default: 0.08,
      },
      releasedAt: Date,
    },
    disputeInfo: {
      requestedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      reason: String,
      details: String,
      requestedAt: Date,
      resolvedAt: Date,
      resolvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
      },
      resolution: String,
      status: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending'
      }
    },
  },
  {
    timestamps: true,
  }
);

// Generate order code before saving - IMPROVED VERSION
orderSchema.pre('save', async function (next) {
  if (this.isNew && !this.code) {
    try {
      // Use a more reliable code generation method
      const randomPart = Math.random().toString(36).substr(2, 6).toUpperCase();
      const timestamp = Date.now().toString(36).substr(-4);
      this.code = `ORD-${randomPart}-${timestamp}`;
    } catch (error) {
      // Fallback if anything fails
      this.code = `ORD-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
    }
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
