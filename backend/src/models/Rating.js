// src/models/Rating.js
const mongoose = require('mongoose');

const ratingSchema = new mongoose.Schema(
  {
    userId: {
      type: String, // Matches User ID format
      required: true,
      ref: 'User',
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Vendor',
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      ref: 'Order',
    },
    value: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator(v) {
          return Number.isInteger(v) || v % 0.5 === 0; // Allow integers or half ratings
        },
        message: 'Rating must be a whole number or half number between 1 and 5',
      },
    },
    comment: {
      type: String,
      trim: true,
      maxLength: 500,
    },
    orderStatus: {
      type: String,
      enum: ['completed', 'delivered'],
      required: true,
    },
    isVerified: {
      type: Boolean,
      default: false, // Will be set to true once order is confirmed completed
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for efficient queries
ratingSchema.index({ vendorId: 1 });
ratingSchema.index({ userId: 1 });
ratingSchema.index({ orderId: 1 });
ratingSchema.index({ vendorId: 1, userId: 1, orderId: 1 }, { unique: true }); // One rating per user per order per vendor

// Virtual for populated user data
ratingSchema.virtual('user', {
  ref: 'User',
  localField: 'userId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for populated vendor data
ratingSchema.virtual('vendor', {
  ref: 'Vendor',
  localField: 'vendorId',
  foreignField: '_id',
  justOne: true,
});

// Virtual for populated order data
ratingSchema.virtual('order', {
  ref: 'Order',
  localField: 'orderId',
  foreignField: '_id',
  justOne: true,
});

// Ensure virtuals are included in JSON output
ratingSchema.set('toJSON', {
  virtuals: true,
  transform(doc, ret) {
    ret.id = ret._id;
    delete ret._id;
    delete ret.__v;
    return ret;
  },
});

ratingSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('Rating', ratingSchema);
