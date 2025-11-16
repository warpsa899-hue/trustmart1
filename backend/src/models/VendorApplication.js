const mongoose = require('mongoose');

const VendorApplicationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  businessName: {
    type: String,
    required: true,
    trim: true
  },
  businessDescription: {
    type: String,
    required: true,
    trim: true
  },
  contactEmail: {
    type: String,
    required: true,
    lowercase: true
  },
  contactPhone: {
    type: String,
    required: true
  },
  address: {
    street: String,
    city: String,
    state: String,
    postalCode: String,
    country: {
      type: String,
      default: 'South Africa'
    }
  },
  businessType: {
    type: String,
    required: true
  },
  taxNumber: {
    type: String,
    required: true
  },
  documents: [{
    name: String,
    url: String,
    type: String
  }],
  status: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending'
  },
  reviewerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  rejectionReason: {
    type: String,
    default: null
  },
  reviewedAt: {
    type: Date,
    default: null
  },
  notes: {
    type: String,
    default: null
  }
}, { timestamps: true });

// Index for faster lookups
VendorApplicationSchema.index({ user: 1 });
VendorApplicationSchema.index({ status: 1 });
VendorApplicationSchema.index({ reviewerId: 1 });

module.exports = mongoose.model('VendorApplication', VendorApplicationSchema);