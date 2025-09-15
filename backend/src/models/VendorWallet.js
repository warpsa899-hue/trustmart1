const mongoose = require('mongoose');

const vendorTransactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['sale', 'commission', 'payout', 'refund', 'chargeback', 'adjustment'],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    currency: {
      type: String,
      enum: ['ZAR', 'USD', 'EUR'],
      default: 'ZAR',
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
    },
    stripeTransactionId: String,
    stripeTransferId: String,
    description: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'cancelled'],
      default: 'pending',
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

const vendorWalletSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      unique: true,
    },

    // Available balance (can be withdrawn)
    availableBalance: {
      ZAR: { type: Number, default: 0, min: 0 },
      USD: { type: Number, default: 0, min: 0 },
      EUR: { type: Number, default: 0, min: 0 },
    },

    // Pending balance (in escrow, awaiting release)
    pendingBalance: {
      ZAR: { type: Number, default: 0, min: 0 },
      USD: { type: Number, default: 0, min: 0 },
      EUR: { type: Number, default: 0, min: 0 },
    },

    // Total earnings (all time)
    totalEarnings: {
      ZAR: { type: Number, default: 0, min: 0 },
      USD: { type: Number, default: 0, min: 0 },
      EUR: { type: Number, default: 0, min: 0 },
    },

    // Total withdrawn
    totalWithdrawn: {
      ZAR: { type: Number, default: 0, min: 0 },
      USD: { type: Number, default: 0, min: 0 },
      EUR: { type: Number, default: 0, min: 0 },
    },

    // Recent transactions (limited to last 500)
    transactions: [vendorTransactionSchema],

    // Payout settings
    payoutSettings: {
      minimumPayout: {
        type: Number,
        default: 100, // Minimum R100 for payout
      },
      autoPayoutEnabled: {
        type: Boolean,
        default: false,
      },
      payoutSchedule: {
        type: String,
        enum: ['daily', 'weekly', 'monthly', 'manual'],
        default: 'manual',
      },
    },

    // Stripe Connect account info
    stripeAccountId: String,
    stripeAccountStatus: {
      type: String,
      enum: ['pending', 'active', 'restricted', 'inactive'],
      default: 'pending',
    },

    // Statistics
    stats: {
      totalSales: { type: Number, default: 0 },
      totalOrders: { type: Number, default: 0 },
      averageOrderValue: {
        ZAR: { type: Number, default: 0 },
        USD: { type: Number, default: 0 },
        EUR: { type: Number, default: 0 },
      },
      monthlyEarnings: {
        type: Map,
        of: {
          ZAR: { type: Number, default: 0 },
          USD: { type: Number, default: 0 },
          EUR: { type: Number, default: 0 },
        },
      },
    },
  },
  {
    timestamps: true,
  }
);

// Methods for wallet operations
vendorWalletSchema.methods.addTransaction = function (transactionData) {
  const transaction = {
    ...transactionData,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Add to transactions array (keep only last 500)
  this.transactions.push(transaction);
  if (this.transactions.length > 500) {
    this.transactions = this.transactions.slice(-500);
  }

  return transaction;
};

vendorWalletSchema.methods.addSale = function (amount, currency = 'ZAR', orderId, metadata = {}) {
  // Add to pending balance (escrow)
  this.pendingBalance[currency] = (this.pendingBalance[currency] || 0) + amount;

  // Update stats
  this.stats.totalSales = (this.stats.totalSales || 0) + amount;
  this.stats.totalOrders = (this.stats.totalOrders || 0) + 1;

  // Record transaction
  return this.addTransaction({
    type: 'sale',
    amount,
    currency,
    orderId,
    description: `Sale from order ${orderId}`,
    status: 'pending',
    ...metadata,
  });
};

vendorWalletSchema.methods.releasePendingBalance = function (
  amount,
  currency = 'ZAR',
  orderId,
  metadata = {}
) {
  // Move from pending to available
  const pendingAmount = this.pendingBalance[currency] || 0;
  const releaseAmount = Math.min(amount, pendingAmount);

  this.pendingBalance[currency] = Math.max(0, pendingAmount - releaseAmount);
  this.availableBalance[currency] = (this.availableBalance[currency] || 0) + releaseAmount;
  this.totalEarnings[currency] = (this.totalEarnings[currency] || 0) + releaseAmount;

  return this.addTransaction({
    type: 'commission',
    amount: releaseAmount,
    currency,
    orderId,
    description: `Funds released from order ${orderId}`,
    status: 'completed',
    ...metadata,
  });
};

vendorWalletSchema.methods.processPayout = function (amount, currency = 'ZAR', metadata = {}) {
  // Deduct from available balance
  const availableAmount = this.availableBalance[currency] || 0;
  const payoutAmount = Math.min(amount, availableAmount);

  this.availableBalance[currency] = Math.max(0, availableAmount - payoutAmount);
  this.totalWithdrawn[currency] = (this.totalWithdrawn[currency] || 0) + payoutAmount;

  return this.addTransaction({
    type: 'payout',
    amount: -payoutAmount,
    currency,
    description: `Payout to bank account`,
    status: 'pending',
    ...metadata,
  });
};

vendorWalletSchema.methods.processRefund = function (
  amount,
  currency = 'ZAR',
  orderId,
  metadata = {}
) {
  // Deduct from available balance first, then pending if needed
  let refundAmount = amount;
  const availableAmount = this.availableBalance[currency] || 0;
  const pendingAmount = this.pendingBalance[currency] || 0;

  if (availableAmount >= refundAmount) {
    this.availableBalance[currency] = availableAmount - refundAmount;
  } else {
    this.availableBalance[currency] = 0;
    refundAmount -= availableAmount;
    this.pendingBalance[currency] = Math.max(0, pendingAmount - refundAmount);
  }

  return this.addTransaction({
    type: 'refund',
    amount: -amount,
    currency,
    orderId,
    description: `Refund for order ${orderId}`,
    status: 'completed',
    ...metadata,
  });
};

vendorWalletSchema.methods.getTotalBalance = function () {
  return {
    ZAR: (this.availableBalance.ZAR || 0) + (this.pendingBalance.ZAR || 0),
    USD: (this.availableBalance.USD || 0) + (this.pendingBalance.USD || 0),
    EUR: (this.availableBalance.EUR || 0) + (this.pendingBalance.EUR || 0),
  };
};

vendorWalletSchema.methods.getAvailableForPayout = function () {
  return {
    ZAR: Math.max(0, (this.availableBalance.ZAR || 0) - this.payoutSettings.minimumPayout),
    USD: Math.max(0, (this.availableBalance.USD || 0) - this.payoutSettings.minimumPayout),
    EUR: Math.max(0, (this.availableBalance.EUR || 0) - this.payoutSettings.minimumPayout),
  };
};

// Static method to get or create vendor wallet
vendorWalletSchema.statics.getVendorWallet = async function (vendorId) {
  let wallet = await this.findOne({ vendorId });

  if (!wallet) {
    wallet = await this.create({
      vendorId,
      availableBalance: { ZAR: 0, USD: 0, EUR: 0 },
      pendingBalance: { ZAR: 0, USD: 0, EUR: 0 },
      totalEarnings: { ZAR: 0, USD: 0, EUR: 0 },
      totalWithdrawn: { ZAR: 0, USD: 0, EUR: 0 },
      transactions: [],
      stats: {
        totalSales: 0,
        totalOrders: 0,
        averageOrderValue: { ZAR: 0, USD: 0, EUR: 0 },
        monthlyEarnings: new Map(),
      },
    });
  }

  return wallet;
};

// Indexes
vendorWalletSchema.index({ vendorId: 1 });
vendorWalletSchema.index({ 'transactions.createdAt': -1 });
vendorWalletSchema.index({ 'transactions.orderId': 1 });
vendorWalletSchema.index({ 'transactions.type': 1 });

module.exports = mongoose.model('VendorWallet', vendorWalletSchema);
