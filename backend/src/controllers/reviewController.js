const Review = require('../models/Review');
const Product = require('../models/Product');
const Order = require('../models/Order');
const User = require('../models/User');
const { validationResult } = require('express-validator');
const mongoose = require('mongoose');
const emailService = require('../services/emailService');

// Create a new review
exports.createReview = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { productId, orderId, rating, title, comment, images } = req.body;
    const userId = req.user.id;

    // Check if the product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check if the order exists and belongs to the user
    const order = await Order.findOne({
      _id: orderId,
      'buyer._id': userId,
      status: { $in: ['delivered', 'completed'] }
    });

    if (!order) {
      return res.status(400).json({ 
        message: 'You can only review products from completed orders' 
      });
    }

    // Check if the product is in the order
    const productInOrder = order.items.some(item => 
      item.product.toString() === productId
    );

    if (!productInOrder) {
      return res.status(400).json({ 
        message: 'This product is not in the specified order' 
      });
    }

    // Check if the user has already reviewed this product for this order
    const existingReview = await Review.findOne({
      user: userId,
      product: productId,
      order: orderId
    });

    if (existingReview) {
      return res.status(400).json({ 
        message: 'You have already reviewed this product for this order' 
      });
    }

    // Create the review
    const review = new Review({
      product: productId,
      user: userId,
      order: orderId,
      rating,
      title,
      comment,
      images: images || [],
      status: 'published' // Auto-publish since it's verified by order
    });

    await review.save();

    // Notify the vendor about the new review
    const vendor = await User.findById(product.vendor);
    if (vendor) {
      await emailService.sendEmail({
        to: vendor.email,
        subject: 'New Product Review',
        template: 'new-product-review',
        context: {
          vendorName: vendor.name,
          productName: product.name,
          rating,
          reviewTitle: title,
          reviewComment: comment,
          productId
        }
      });
    }

    res.status(201).json({
      message: 'Review submitted successfully',
      review
    });
  } catch (error) {
    console.error('Error creating review:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get reviews for a product
exports.getProductReviews = async (req, res) => {
  try {
    const { productId } = req.params;
    const { page = 1, limit = 10, sort = 'newest' } = req.query;

    // Validate product ID
    if (!mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Set up sorting options
    let sortOption = {};
    switch (sort) {
      case 'highest':
        sortOption = { rating: -1 };
        break;
      case 'lowest':
        sortOption = { rating: 1 };
        break;
      case 'helpful':
        sortOption = { 'helpful.count': -1 };
        break;
      case 'newest':
      default:
        sortOption = { createdAt: -1 };
    }

    // Query for published reviews only
    const query = { 
      product: productId,
      status: 'published'
    };

    // Count total reviews
    const total = await Review.countDocuments(query);

    // Get paginated reviews
    const reviews = await Review.find(query)
      .sort(sortOption)
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('user', 'name avatar')
      .lean();

    // Calculate rating distribution
    const ratingDistribution = await Review.aggregate([
      { $match: { product: mongoose.Types.ObjectId(productId), status: 'published' } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
      { $sort: { _id: -1 } }
    ]);

    // Format distribution for frontend
    const distribution = Array.from({ length: 5 }, (_, i) => {
      const rating = 5 - i;
      const found = ratingDistribution.find(item => item._id === rating);
      return {
        rating,
        count: found ? found.count : 0,
        percentage: found ? (found.count / total) * 100 : 0
      };
    });

    res.json({
      reviews,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      },
      stats: {
        averageRating: product.averageRating || 0,
        totalReviews: total,
        distribution
      }
    });
  } catch (error) {
    console.error('Error fetching product reviews:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get reviews by a user
exports.getUserReviews = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 10 } = req.query;

    const total = await Review.countDocuments({ user: userId });

    const reviews = await Review.find({ user: userId })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('product', 'name images price')
      .lean();

    res.json({
      reviews,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching user reviews:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update a review
exports.updateReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { rating, title, comment, images } = req.body;
    const userId = req.user.id;

    // Find the review and check ownership
    const review = await Review.findOne({
      _id: reviewId,
      user: userId
    });

    if (!review) {
      return res.status(404).json({ 
        message: 'Review not found or you do not have permission to update it' 
      });
    }

    // Update the review
    review.rating = rating || review.rating;
    review.title = title || review.title;
    review.comment = comment || review.comment;
    if (images) review.images = images;

    await review.save();

    res.json({
      message: 'Review updated successfully',
      review
    });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete a review
exports.deleteReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user.id;

    // Find the review and check ownership
    const review = await Review.findOne({
      _id: reviewId,
      user: userId
    });

    if (!review) {
      return res.status(404).json({ 
        message: 'Review not found or you do not have permission to delete it' 
      });
    }

    await Review.findByIdAndDelete(reviewId);

    res.json({
      message: 'Review deleted successfully'
    });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Mark a review as helpful
exports.markReviewHelpful = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user.id;

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if user already marked this review as helpful
    const alreadyMarked = review.helpful.users.includes(userId);

    if (alreadyMarked) {
      // Remove the helpful mark
      review.helpful.users.pull(userId);
      review.helpful.count = Math.max(0, review.helpful.count - 1);
    } else {
      // Add the helpful mark
      review.helpful.users.push(userId);
      review.helpful.count += 1;
    }

    await review.save();

    res.json({
      message: alreadyMarked ? 'Helpful mark removed' : 'Review marked as helpful',
      helpful: {
        count: review.helpful.count,
        isMarkedByUser: !alreadyMarked
      }
    });
  } catch (error) {
    console.error('Error marking review as helpful:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Vendor response to a review
exports.vendorResponse = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { comment } = req.body;
    const vendorId = req.user.id;

    if (!comment || comment.trim() === '') {
      return res.status(400).json({ message: 'Response comment is required' });
    }

    const review = await Review.findById(reviewId)
      .populate('product');

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if the user is the vendor of the product
    if (review.product.vendor.toString() !== vendorId) {
      return res.status(403).json({ 
        message: 'You do not have permission to respond to this review' 
      });
    }

    // Add or update vendor response
    review.vendorResponse = {
      comment,
      createdAt: new Date()
    };

    await review.save();

    // Notify the reviewer about the vendor's response
    const reviewer = await User.findById(review.user);
    if (reviewer) {
      await emailService.sendEmail({
        to: reviewer.email,
        subject: 'Vendor Responded to Your Review',
        template: 'vendor-review-response',
        context: {
          userName: reviewer.name,
          productName: review.product.name,
          vendorName: req.user.name,
          responseComment: comment
        }
      });
    }

    res.json({
      message: 'Response added successfully',
      vendorResponse: review.vendorResponse
    });
  } catch (error) {
    console.error('Error adding vendor response:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Admin: Moderate reviews
exports.moderateReview = async (req, res) => {
  try {
    const { reviewId } = req.params;
    const { status, reason } = req.body;
    const adminId = req.user.id;

    if (!['published', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    const review = await Review.findById(reviewId)
      .populate('user product');

    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Update review status
    review.status = status;
    await review.save();

    // If rejected, notify the user
    if (status === 'rejected' && review.user.email) {
      await emailService.sendEmail({
        to: review.user.email,
        subject: 'Your Product Review Status Update',
        template: 'review-rejected',
        context: {
          userName: review.user.name,
          productName: review.product.name,
          reason: reason || 'The review violated our community guidelines'
        }
      });
    }

    res.json({
      message: `Review ${status === 'published' ? 'published' : 'rejected'} successfully`,
      review
    });
  } catch (error) {
    console.error('Error moderating review:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};