// src/models/Vendor.js
const mongoose = require('mongoose');
const slugify = require('slugify');

// Only create the schema if it doesn't exist
const vendorSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      lowercase: true,
    },
    description: {
      type: String,
      trim: true,
    },
    contactEmail: {
      type: String,
      required: true,
      lowercase: true,
    },
    contactPhone: {
      type: String,
      required: true,
    },
    address: {
      street: String,
      city: String,
      state: String,
      postalCode: String,
      country: {
        type: String,
        default: 'South Africa',
      },
    },
    businessType: String,
    taxNumber: String,
    status: {
      type: String,
      enum: ['active', 'inactive', 'pending'],
      default: 'pending',
    },
    ownerId: {
      type: String, // Changed to String to match user ID format
      required: true,
    },
    // Stripe Connect information
    stripeAccountId: {
      type: String,
      unique: true,
      sparse: true, // Allow null values but ensure uniqueness when not null
    },
    stripeAccountStatus: {
      type: String,
      enum: ['pending', 'active', 'inactive'],
      default: 'pending',
    },
    paymentEnabled: {
      type: Boolean,
      default: false,
    },
    // Statistics
    totalSales: {
      type: Number,
      default: 0,
    },
    totalOrders: {
      type: Number,
      default: 0,
    },
    // Rating statistics
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    ratingCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Generate slug before saving
vendorSchema.pre('save', function (next) {
  if (this.isModified('name')) {
    this.slug = slugify(this.name, { lower: true });
  }
  next();
});

// Method to update rating statistics
vendorSchema.methods.updateRatingStats = async function () {
  const Rating = require('./Rating');
  const stats = await Rating.aggregate([
    { $match: { vendorId: this._id, isVerified: true } },
    {
      $group: {
        _id: null,
        averageRating: { $avg: '$value' },
        ratingCount: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    this.averageRating = Math.round(stats[0].averageRating * 10) / 10; // Round to 1 decimal place
    this.ratingCount = stats[0].ratingCount;
  } else {
    this.averageRating = 0;
    this.ratingCount = 0;
  }

  await this.save();
  return { averageRating: this.averageRating, ratingCount: this.ratingCount };
};

// Export the model only if it hasn't been compiled
module.exports = mongoose.models.Vendor || mongoose.model('Vendor', vendorSchema);
