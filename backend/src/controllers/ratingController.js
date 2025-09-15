// src/controllers/ratingController.js
const mongoose = require('mongoose');
const Rating = require('../models/Rating');
const Vendor = require('../models/Vendor');
const Order = require('../models/Order');

// Create a rating for a vendor (only after completed order)
exports.create = async (req, res) => {
  try {
    const { vendorId } = req.params;
    const { value, comment, orderId } = req.body;
    const userId = req.user.id;

    // Validate vendorId
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ message: 'Invalid vendor ID' });
    }

    // Validate orderId
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res.status(400).json({ message: 'Invalid order ID' });
    }

    // Check if vendor exists
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    // Check if order exists and belongs to the user
    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    if (order.userId !== userId) {
      return res.status(403).json({ message: 'You can only rate orders that belong to you' });
    }

    // Check if order is completed/delivered
    if (!['completed', 'delivered'].includes(order.status)) {
      return res.status(400).json({
        message: 'You can only rate vendors after your order has been completed or delivered',
      });
    }

    // Check if rating already exists for this user, vendor, and order
    const existingRating = await Rating.findOne({ userId, vendorId, orderId });
    if (existingRating) {
      return res.status(400).json({
        message: 'You have already rated this vendor for this order',
      });
    }

    // Validate rating value
    if (!value || value < 1 || value > 5) {
      return res.status(400).json({
        message: 'Rating value must be between 1 and 5',
      });
    }

    // Create the rating
    const rating = new Rating({
      userId,
      vendorId,
      orderId,
      value: parseFloat(value),
      comment: comment || '',
      orderStatus: order.status,
      isVerified: true, // Auto-verify since we've checked the order
    });

    await rating.save();

    // Update vendor rating statistics
    await vendor.updateRatingStats();

    // Populate the rating with user info for response
    await rating.populate('user', 'name');

    res.status(201).json({
      message: 'Rating submitted successfully',
      rating,
    });
  } catch (error) {
    console.error('Error creating rating:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get all ratings for a vendor
exports.list = async (req, res) => {
  try {
    const { vendorId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    // Validate vendorId
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ message: 'Invalid vendor ID' });
    }

    // Check if vendor exists
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [ratings, total] = await Promise.all([
      Rating.find({ vendorId, isVerified: true })
        .populate('user', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Rating.countDocuments({ vendorId, isVerified: true }),
    ]);

    res.json({
      ratings,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
      averageRating: vendor.averageRating,
      ratingCount: vendor.ratingCount,
    });
  } catch (error) {
    console.error('Error fetching ratings:', error);
    res.status(500).json({ message: error.message });
  }
};

// Get rating statistics for a vendor
exports.getStats = async (req, res) => {
  try {
    const { vendorId } = req.params;

    // Validate vendorId
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ message: 'Invalid vendor ID' });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    // Get rating distribution
    const ratingDistribution = await Rating.aggregate([
      { $match: { vendorId: mongoose.Types.ObjectId(vendorId), isVerified: true } },
      {
        $group: {
          _id: '$value',
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    // Convert to a more usable format
    const distribution = {};
    for (let i = 1; i <= 5; i++) {
      distribution[i] = 0;
    }

    ratingDistribution.forEach((item) => {
      distribution[item._id] = item.count;
    });

    res.json({
      averageRating: vendor.averageRating,
      ratingCount: vendor.ratingCount,
      distribution,
    });
  } catch (error) {
    console.error('Error fetching rating stats:', error);
    res.status(500).json({ message: error.message });
  }
};

// Update a rating (only by the user who created it)
exports.update = async (req, res) => {
  try {
    const { vendorId, ratingId } = req.params;
    const { value, comment } = req.body;
    const userId = req.user.id;

    // Validate IDs
    if (!mongoose.Types.ObjectId.isValid(vendorId) || !mongoose.Types.ObjectId.isValid(ratingId)) {
      return res.status(400).json({ message: 'Invalid vendor or rating ID' });
    }

    // Find the rating
    const rating = await Rating.findOne({ _id: ratingId, vendorId, userId });
    if (!rating) {
      return res.status(404).json({
        message: 'Rating not found or you do not have permission to update it',
      });
    }

    // Validate rating value if provided
    if (value !== undefined && (value < 1 || value > 5)) {
      return res.status(400).json({
        message: 'Rating value must be between 1 and 5',
      });
    }

    // Update the rating
    if (value !== undefined) rating.value = parseFloat(value);
    if (comment !== undefined) rating.comment = comment;
    rating.updatedAt = new Date();

    await rating.save();

    // Update vendor rating statistics
    const vendor = await Vendor.findById(vendorId);
    await vendor.updateRatingStats();

    await rating.populate('user', 'name');

    res.json({
      message: 'Rating updated successfully',
      rating,
    });
  } catch (error) {
    console.error('Error updating rating:', error);
    res.status(500).json({ message: error.message });
  }
};

// Delete a rating (only by the user who created it or admin)
exports.remove = async (req, res) => {
  try {
    const { vendorId, ratingId } = req.params;
    const userId = req.user.id;
    const userRole = req.user.role;

    // Validate IDs
    if (!mongoose.Types.ObjectId.isValid(vendorId) || !mongoose.Types.ObjectId.isValid(ratingId)) {
      return res.status(400).json({ message: 'Invalid vendor or rating ID' });
    }

    // Find the rating
    const rating = await Rating.findOne({ _id: ratingId, vendorId });
    if (!rating) {
      return res.status(404).json({ message: 'Rating not found' });
    }

    // Check permissions - user can delete their own rating, admin can delete any
    if (rating.userId !== userId && userRole !== 'admin') {
      return res.status(403).json({
        message: 'You do not have permission to delete this rating',
      });
    }

    await Rating.findByIdAndDelete(ratingId);

    // Update vendor rating statistics
    const vendor = await Vendor.findById(vendorId);
    await vendor.updateRatingStats();

    res.json({
      message: 'Rating deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting rating:', error);
    res.status(500).json({ message: error.message });
  }
};
