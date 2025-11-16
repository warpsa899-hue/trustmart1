const User = require('../models/User');
const Vendor = require('../models/Vendor');
const Product = require('../models/Product');
const Order = require('../models/Order');
const PlatformWallet = require('../models/PlatformWallet');

// Get dashboard analytics
exports.getDashboardAnalytics = async (req, res) => {
  try {
    const [
      totalUsers,
      totalVendors,
      totalProducts,
      totalOrders,
      activeUsers,
      activeVendors,
      recentOrders,
      platformWallet,
    ] = await Promise.all([
      User.countDocuments(),
      Vendor.countDocuments(),
      Product.countDocuments(),
      Order.countDocuments(),
      User.countDocuments({ isActive: true }),
      Vendor.countDocuments({ status: 'active' }),
      Order.find().sort({ createdAt: -1 }).limit(10).populate('user', 'name email'),
      PlatformWallet.getPlatformWallet(),
    ]);

    // Get user registration stats for the last 12 months
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);

    const userRegistrationStats = await User.aggregate([
      {
        $match: { createdAt: { $gte: twelveMonthsAgo } },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 },
      },
    ]);

    // Get order statistics
    const orderStats = await Order.aggregate([
      {
        $match: { createdAt: { $gte: twelveMonthsAgo } },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            status: '$status',
          },
          count: { $sum: 1 },
          totalAmount: { $sum: '$totalAmount' },
        },
      },
    ]);

    // Get vendor growth stats
    const vendorStats = await Vendor.aggregate([
      {
        $match: { createdAt: { $gte: twelveMonthsAgo } },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { '_id.year': 1, '_id.month': 1 },
      },
    ]);

    // User distribution by role
    const userRoleDistribution = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
        },
      },
    ]);

    res.json({
      summary: {
        totalUsers,
        totalVendors,
        totalProducts,
        totalOrders,
        activeUsers,
        activeVendors,
        platformWallet: {
          balance: platformWallet.getAvailableBalance(),
          escrowHeld: platformWallet.escrowHeld,
          totalCommissions: platformWallet.totalCommissions,
        },
      },
      charts: {
        userRegistrations: userRegistrationStats,
        orderStatistics: orderStats,
        vendorGrowth: vendorStats,
        userRoleDistribution,
      },
      recentActivity: {
        recentOrders: recentOrders.map((order) => ({
          _id: order._id,
          user: order.user,
          totalAmount: order.totalAmount,
          status: order.status,
          createdAt: order.createdAt,
        })),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all users with pagination and filtering
exports.getUsers = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = '',
      role = '',
      status = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const query = {};

    // Search filter
    if (search) {
      query.$or = [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }];
    }

    // Role filter
    if (role) {
      query.role = role;
    }

    // Status filter
    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }

    const sortObj = {};
    sortObj[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [users, totalUsers] = await Promise.all([
      User.find(query).sort(sortObj).skip(skip).limit(parseInt(limit)).select('-passwordHash'),
      User.countDocuments(query),
    ]);

    res.json({
      users,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalUsers / parseInt(limit)),
        totalUsers,
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get user details
exports.getUserDetails = async (req, res) => {
  try {
    const { userId } = req.params;

    const user = await User.findById(userId).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get user's orders
    const orders = await Order.find({ user: userId }).sort({ createdAt: -1 }).limit(10);

    // Get vendor info if user is a vendor
    let vendor = null;
    if (user.role === 'vendor') {
      vendor = await Vendor.findOne({ ownerId: userId });
    }

    res.json({
      user,
      orders,
      vendor,
      stats: {
        totalOrders: orders.length,
        totalSpent: orders.reduce((sum, order) => sum + order.totalAmount, 0),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update user (admin can modify any user)
exports.updateUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const updates = req.body;

    // Remove sensitive fields that shouldn't be updated this way
    delete updates.passwordHash;
    delete updates._id;
    delete updates.__v;

    const user = await User.findByIdAndUpdate(
      userId,
      { ...updates, updatedAt: new Date() },
      { new: true, runValidators: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Log admin action
    console.log(`Admin ${req.user.id} updated user ${userId}:`, updates);

    res.json({ user, message: 'User updated successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Suspend/Unsuspend user
exports.toggleUserStatus = async (req, res) => {
  try {
    const { userId } = req.params;
    const { isActive, reason } = req.body;

    const user = await User.findByIdAndUpdate(
      userId,
      { isActive, updatedAt: new Date() },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Log admin action
    const action = isActive ? 'activated' : 'suspended';
    console.log(
      `Admin ${req.user.id} ${action} user ${userId}. Reason: ${reason || 'No reason provided'}`
    );

    res.json({
      user,
      message: `User ${action} successfully`,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete user (soft delete by deactivating)
exports.deleteUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body;

    // Instead of hard delete, we deactivate and mark as deleted
    const user = await User.findByIdAndUpdate(
      userId,
      {
        isActive: false,
        deletedAt: new Date(),
        updatedAt: new Date(),
      },
      { new: true }
    ).select('-passwordHash');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Also deactivate any vendor account
    if (user.role === 'vendor') {
      await Vendor.updateMany({ ownerId: userId }, { status: 'inactive', updatedAt: new Date() });
    }

    // Log admin action
    console.log(
      `Admin ${req.user.id} deleted user ${userId}. Reason: ${reason || 'No reason provided'}`
    );

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get platform wallet details
exports.getPlatformWallet = async (req, res) => {
  try {
    const wallet = await PlatformWallet.getPlatformWallet();

    res.json({
      balance: wallet.getAvailableBalance(),
      escrowHeld: wallet.escrowHeld,
      totalBalance: wallet.getTotalBalance(),
      totalCommissions: wallet.totalCommissions,
      stats: wallet.stats,
      configuration: {
        commissionRate: wallet.commissionRate,
        escrowHoldPeriod: wallet.escrowHoldPeriod,
      },
      recentTransactions: wallet.transactions
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 50),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update platform wallet configuration
exports.updatePlatformConfig = async (req, res) => {
  try {
    const { commissionRate, escrowHoldPeriod } = req.body;

    const wallet = await PlatformWallet.getPlatformWallet();

    if (commissionRate !== undefined) {
      wallet.commissionRate = commissionRate;
    }

    if (escrowHoldPeriod !== undefined) {
      wallet.escrowHoldPeriod = escrowHoldPeriod;
    }

    await wallet.save();

    // Log admin action
    console.log(`Admin ${req.user.id} updated platform configuration:`, {
      commissionRate,
      escrowHoldPeriod,
    });

    res.json({
      wallet: {
        commissionRate: wallet.commissionRate,
        escrowHoldPeriod: wallet.escrowHoldPeriod,
      },
      message: 'Platform configuration updated successfully',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get all orders with admin controls
exports.getOrders = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status = '',
      search = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    const query = {};

    if (status) {
      query.status = status;
    }

    if (search) {
      // Search in order ID or user email
      const users = await User.find({
        email: new RegExp(search, 'i'),
      }).select('_id');

      query.$or = [{ _id: new RegExp(search, 'i') }, { user: { $in: users.map((u) => u._id) } }];
    }

    const sortObj = {};
    sortObj[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [orders, totalOrders] = await Promise.all([
      Order.find(query)
        .populate('user', 'name email')
        .populate('vendor', 'name')
        .sort(sortObj)
        .skip(skip)
        .limit(parseInt(limit)),
      Order.countDocuments(query),
    ]);

    res.json({
      orders,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(totalOrders / parseInt(limit)),
        totalOrders,
        limit: parseInt(limit),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Release escrow (admin override)
exports.releaseEscrow = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Update order status
    order.status = 'completed';
    order.updatedAt = new Date();
    await order.save();

    // Process escrow release in platform wallet
    const wallet = await PlatformWallet.getPlatformWallet();
    const commissionAmount = order.totalAmount * wallet.commissionRate;

    wallet.releaseEscrow(commissionAmount, 'ZAR', {
      orderId: order._id,
      reason: reason || 'Admin manual release',
    });

    await wallet.save();

    // Log admin action
    console.log(
      `Admin ${req.user.id} released escrow for order ${orderId}. Reason: ${reason || 'No reason provided'}`
    );

    res.json({
      order,
      message: 'Escrow released successfully',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Process refund (admin)
exports.processRefund = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { amount, reason, resolution, approved } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    // Check if order is in dispute
    if (order.status !== 'in_dispute' && !approved) {
      return res.status(400).json({ 
        message: 'This order is not in dispute status',
        currentStatus: order.status
      });
    }

    // Update order status based on admin decision
    if (approved) {
      order.status = 'refunded';
      order.escrow.status = 'refunded';
      
      if (order.disputeInfo) {
        order.disputeInfo.status = 'approved';
        order.disputeInfo.resolution = resolution || 'Refund approved by admin';
        order.disputeInfo.resolvedAt = new Date();
        order.disputeInfo.resolvedBy = req.user.id;
      }
      
      // Process refund in platform wallet
      const wallet = await PlatformWallet.getPlatformWallet();
      const refundAmount = amount || order.total;
      const refundCommission = refundAmount * wallet.commissionRate;

      wallet.refundCommission(refundCommission, 'ZAR', {
        orderId: order._id,
        reason: reason || 'Admin approved refund',
      });

      await wallet.save();
      
      // Send email notifications
      const emailService = require('../services/emailService');
      
      // Notify buyer
      await emailService.sendEmail({
        to: order.buyer.email,
        subject: 'Your Refund Request Has Been Approved',
        template: 'refund-approved',
        context: {
          name: order.buyer.name,
          orderCode: order.code,
          amount: refundAmount,
          reason: resolution || 'Refund approved by admin'
        }
      });
      
      // Notify vendor
      await emailService.sendEmail({
        to: order.vendor.contactEmail,
        subject: 'Order Refund Notification',
        template: 'vendor-refund-notification',
        context: {
          vendorName: order.vendor.name,
          orderCode: order.code,
          amount: refundAmount,
          reason: resolution || 'Refund approved by admin'
        }
      });
    } else {
      // Reject the refund request
      order.status = 'delivered'; // Revert to delivered status
      
      if (order.disputeInfo) {
        order.disputeInfo.status = 'rejected';
        order.disputeInfo.resolution = resolution || 'Refund rejected by admin';
        order.disputeInfo.resolvedAt = new Date();
        order.disputeInfo.resolvedBy = req.user.id;
      }
      
      // Send email notifications
      const emailService = require('../services/emailService');
      
      // Notify buyer
      await emailService.sendEmail({
        to: order.buyer.email,
        subject: 'Your Refund Request Has Been Declined',
        template: 'refund-rejected',
        context: {
          name: order.buyer.name,
          orderCode: order.code,
          reason: resolution || 'Refund request declined by admin'
        }
      });
      
      // Notify vendor
      await emailService.sendEmail({
        to: order.vendor.contactEmail,
        subject: 'Dispute Resolution Notification',
        template: 'vendor-dispute-resolved',
        context: {
          vendorName: order.vendor.name,
          orderCode: order.code,
          resolution: resolution || 'Refund request declined by admin'
        }
      });
    }

    order.updatedAt = new Date();
    await order.save();

    // Log admin action
    console.log(
      `Admin ${req.user.id} processed dispute for order ${orderId}. Decision: ${approved ? 'Approved' : 'Rejected'}. Reason: ${resolution || 'No reason provided'}`
    );

    res.json({
      order,
      message: approved ? 'Refund processed successfully' : 'Refund request rejected',
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
