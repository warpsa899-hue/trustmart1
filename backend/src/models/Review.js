const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const reviewSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
      index: true
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    order: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      required: true,
      index: true
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },
    images: [{
      url: String,
      publicId: String
    }],
    helpful: {
      count: {
        type: Number,
        default: 0
      },
      users: [{
        type: Schema.Types.ObjectId,
        ref: 'User'
      }]
    },
    verified: {
      type: Boolean,
      default: true // Verified by default since it's tied to an order
    },
    status: {
      type: String,
      enum: ['pending', 'published', 'rejected'],
      default: 'pending'
    },
    vendorResponse: {
      comment: String,
      createdAt: Date
    }
  },
  { timestamps: true }
);

// Compound index to ensure a user can only review a product once per order
reviewSchema.index({ user: 1, product: 1, order: 1 }, { unique: true });

// Static method to calculate average rating for a product
reviewSchema.statics.calculateAverageRating = async function(productId) {
  const result = await this.aggregate([
    { $match: { product: mongoose.Types.ObjectId(productId), status: 'published' } },
    { $group: { _id: '$product', averageRating: { $avg: '$rating' }, count: { $sum: 1 } } }
  ]);
  
  // Update the product with the new average rating
  if (result.length > 0) {
    await mongoose.model('Product').findByIdAndUpdate(productId, {
      averageRating: Math.round(result[0].averageRating * 10) / 10, // Round to 1 decimal place
      reviewCount: result[0].count
    });
  } else {
    // No reviews, reset to default values
    await mongoose.model('Product').findByIdAndUpdate(productId, {
      averageRating: 0,
      reviewCount: 0
    });
  }
};

// After saving a review, update the product's average rating
reviewSchema.post('save', function() {
  this.constructor.calculateAverageRating(this.product);
});

// After updating a review, update the product's average rating
reviewSchema.post('findOneAndUpdate', async function(doc) {
  if (doc) {
    await doc.constructor.calculateAverageRating(doc.product);
  }
});

// After deleting a review, update the product's average rating
reviewSchema.post('findOneAndDelete', async function(doc) {
  if (doc) {
    await doc.constructor.calculateAverageRating(doc.product);
  }
});

const Review = mongoose.model('Review', reviewSchema);

module.exports = Review;