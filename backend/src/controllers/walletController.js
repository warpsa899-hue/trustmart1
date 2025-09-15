// src/controllers/walletController.js
const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');

// Helper function to determine owner type from user role
const getOwnerTypeFromRole = (role) => {
  if (role === 'vendor') return 'vendor';
  if (role === 'admin') return 'admin';
  return 'user'; // Default for customers and other roles
};

// GET /wallets/me - get current user's wallet and recent transactions
exports.getMyWallet = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const ownerType = getOwnerTypeFromRole(userRole);

    // Find or create wallet for user
    const wallet = await Wallet.findOrCreateForOwner(ownerType, userId);

    // Get recent transactions (last 50)
    const transactions = await Transaction.find({ wallet: wallet._id })
      .populate('orderId', 'code status total')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    // Get transaction summary for current month
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const monthlyStats = await Transaction.aggregate([
      {
        $match: {
          wallet: wallet._id,
          createdAt: { $gte: startOfMonth },
          status: 'completed',
        },
      },
      {
        $group: {
          _id: '$type',
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
    ]);

    const summary = {
      totalCredits: 0,
      totalDebits: 0,
      transactionCount: 0,
    };

    monthlyStats.forEach((stat) => {
      if (stat.total > 0) {
        summary.totalCredits += stat.total;
      } else {
        summary.totalDebits += Math.abs(stat.total);
      }
      summary.transactionCount += stat.count;
    });

    res.json({
      wallet,
      transactions,
      summary,
      limits: {
        daily: wallet.dailyLimit,
        monthly: wallet.monthlyLimit,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /wallets/fund - mock funding (credit wallet)
exports.fundWallet = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const userId = req.user?.id;
    const userRole = req.user?.role;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { amount, gateway = 'mock', description } = req.body;

    // Validate amount
    if (amount <= 0 || amount > 100000) {
      await session.abortTransaction();
      return res.status(400).json({
        message: 'Invalid amount. Must be between 0 and 100,000 ZAR',
      });
    }

    const ownerType = getOwnerTypeFromRole(userRole);

    // Find or create wallet
    const wallet = await Wallet.findOrCreateForOwner(ownerType, userId).session(session);

    if (!wallet.isActive) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Wallet is not active' });
    }

    // Create funding transaction
    const transaction = await Transaction.createWithBalance(
      wallet._id,
      {
        type: 'fund',
        amount,
        status: 'completed', // Mock funding is instant
        meta: {
          gateway,
          gatewayTransactionId: `mock_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          description: description || 'Mock wallet funding',
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
        },
      },
      session
    );

    await session.commitTransaction();

    // Get updated wallet
    const updatedWallet = await Wallet.findById(wallet._id);

    res.status(201).json({
      wallet: updatedWallet,
      transaction,
      message: 'Wallet funded successfully',
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

// POST /wallets/withdraw - mock withdraw (debit wallet)
exports.withdrawWallet = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const userId = req.user?.id;
    const userRole = req.user?.role;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { amount, bankAccount, description } = req.body;

    // Validate amount
    if (amount <= 0 || amount > 50000) {
      await session.abortTransaction();
      return res.status(400).json({
        message: 'Invalid amount. Must be between 0 and 50,000 ZAR per withdrawal',
      });
    }

    const ownerType = getOwnerTypeFromRole(userRole);

    // Find wallet
    const wallet = await Wallet.findOne({ ownerType, ownerId: userId }).session(session);
    if (!wallet) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Wallet not found' });
    }

    if (!wallet.isActive) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Wallet is not active' });
    }

    // Check sufficient balance
    if (!wallet.canDebit(amount)) {
      await session.abortTransaction();
      return res.status(400).json({
        message: 'Insufficient balance',
        availableBalance: wallet.balance,
      });
    }

    // Create withdrawal transaction (marked as pending for real-world processing)
    const transaction = await Transaction.createWithBalance(
      wallet._id,
      {
        type: 'withdraw',
        amount,
        status: 'pending', // Withdrawals typically require processing
        meta: {
          gateway: 'bank_transfer',
          gatewayTransactionId: `withdraw_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          description: description || 'Wallet withdrawal',
          bankAccount: bankAccount
            ? {
                accountNumber: bankAccount.accountNumber?.replace(/\d(?=\d{4})/g, '*'), // Mask account number
                bankName: bankAccount.bankName,
                accountHolder: bankAccount.accountHolder,
              }
            : null,
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
        },
      },
      session
    );

    await session.commitTransaction();

    // Get updated wallet
    const updatedWallet = await Wallet.findById(wallet._id);

    res.status(201).json({
      wallet: updatedWallet,
      transaction,
      message: 'Withdrawal request submitted successfully. Processing may take 1-3 business days.',
      estimatedProcessingTime: '1-3 business days',
    });
  } catch (err) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

// GET /wallets/transactions - get detailed transaction history
exports.getTransactionHistory = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    const userRole = req.user?.role;

    if (!userId || !mongoose.isValidObjectId(userId)) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const page = Math.max(parseInt(req.query.page || '1', 10), 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit || '20', 10), 1), 100);
    const skip = (page - 1) * limit;

    const { type, status, startDate, endDate } = req.query;

    const ownerType = getOwnerTypeFromRole(userRole);

    // Find wallet
    const wallet = await Wallet.findOne({ ownerType, ownerId: userId });
    if (!wallet) {
      return res.status(404).json({ message: 'Wallet not found' });
    }

    // Build filter
    const filter = { wallet: wallet._id };
    if (type) filter.type = type;
    if (status) filter.status = status;
    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) filter.createdAt.$gte = new Date(startDate);
      if (endDate) filter.createdAt.$lte = new Date(endDate);
    }

    const [transactions, total] = await Promise.all([
      Transaction.find(filter)
        .populate('orderId', 'code status total vendor')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Transaction.countDocuments(filter),
    ]);

    res.json({
      transactions,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      wallet: {
        id: wallet._id,
        balance: wallet.balance,
        currency: wallet.currency,
      },
    });
  } catch (err) {
    next(err);
  }
};

// POST /wallets/topup - stub for wallet top-up
exports.topup = async (req, res) => {
  const { amount } = req.body || {};
  if (!amount) return res.status(400).json({ message: 'amount required' });
  return res.status(201).json({ message: 'Wallet topup (stub)', amount });
};

// GET /wallets/list - stub for listing wallets
exports.list = async (req, res) => res.json({ wallets: [], message: 'Wallets list (stub)' });

// Alias functions for route compatibility
exports.deposit = exports.fundWallet;
exports.withdraw = exports.withdrawWallet;
