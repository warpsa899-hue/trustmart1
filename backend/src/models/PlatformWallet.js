const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['commission', 'payout', 'refund', 'dispute', 'adjustment'],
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
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    userId: {
      type: String, // User ID string format
    },
    stripeTransactionId: String,
    description: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'cancelled'],
      default: 'completed',
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

const platformWalletSchema = new mongoose.Schema(
  {
    // Platform wallet balances by currency
    balance: {
      ZAR: { type: Number, default: 0, min: 0 },
      USD: { type: Number, default: 0, min: 0 },
      EUR: { type: Number, default: 0, min: 0 },
    },

    // Escrow funds being held (not yet released to vendors)
    escrowHeld: {
      ZAR: { type: Number, default: 0, min: 0 },
      USD: { type: Number, default: 0, min: 0 },
      EUR: { type: Number, default: 0, min: 0 },
    },

    // Total commissions earned
    totalCommissions: {
      ZAR: { type: Number, default: 0, min: 0 },
      USD: { type: Number, default: 0, min: 0 },
      EUR: { type: Number, default: 0, min: 0 },
    },

    // Recent transactions (limited to last 1000)
    transactions: [transactionSchema],

    // Statistics
    stats: {
      totalOrders: { type: Number, default: 0 },
      totalRevenue: {
        ZAR: { type: Number, default: 0 },
        USD: { type: Number, default: 0 },
        EUR: { type: Number, default: 0 },
      },
      monthlyRevenue: {
        type: Map,
        of: {
          ZAR: { type: Number, default: 0 },
          USD: { type: Number, default: 0 },
          EUR: { type: Number, default: 0 },
        },
      },
      averageOrderValue: {
        ZAR: { type: Number, default: 0 },
        USD: { type: Number, default: 0 },
        EUR: { type: Number, default: 0 },
      },
    },

    // Configuration
    commissionRate: {
      type: Number,
      default: 0.08, // 8% commission
      min: 0,
      max: 1,
    },

    escrowHoldPeriod: {
      type: Number,
      default: 7, // days
    },
  },
  {
    timestamps: true,
    // Ensure only one platform wallet exists
    capped: { size: 1024 * 1024, max: 1 },
  }
);

// Methods for wallet operations
platformWalletSchema.methods.addTransaction = function (transactionData) {
  const transaction = {
    ...transactionData,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  // Add to transactions array (keep only last 1000)
  this.transactions.push(transaction);
  if (this.transactions.length > 1000) {
    this.transactions = this.transactions.slice(-1000);
  }

  return transaction;
};

platformWalletSchema.methods.addCommission = function (amount, currency = 'ZAR', metadata = {}) {
  // Add to balance
  this.balance[currency] = (this.balance[currency] || 0) + amount;

  // Add to total commissions
  this.totalCommissions[currency] = (this.totalCommissions[currency] || 0) + amount;

  // Record transaction
  return this.addTransaction({
    type: 'commission',
    amount,
    currency,
    description: `Commission earned from order ${metadata.orderId || 'N/A'}`,
    status: 'completed',
    ...metadata,
  });
};

platformWalletSchema.methods.holdEscrow = function (amount, currency = 'ZAR', metadata = {}) {
  // Move funds to escrow
  this.escrowHeld[currency] = (this.escrowHeld[currency] || 0) + amount;

  return this.addTransaction({
    type: 'commission',
    amount,
    currency,
    description: `Escrow held for order ${metadata.orderId || 'N/A'}`,
    status: 'pending',
    ...metadata,
  });
};

platformWalletSchema.methods.releaseEscrow = function (amount, currency = 'ZAR', metadata = {}) {
  // Release from escrow to balance
  this.escrowHeld[currency] = Math.max(0, (this.escrowHeld[currency] || 0) - amount);
  this.balance[currency] = (this.balance[currency] || 0) + amount;

  return this.addTransaction({
    type: 'commission',
    amount,
    currency,
    description: `Escrow released for order ${metadata.orderId || 'N/A'}`,
    status: 'completed',
    ...metadata,
  });
};

platformWalletSchema.methods.refundCommission = function (amount, currency = 'ZAR', metadata = {}) {
  // Deduct from balance
  this.balance[currency] = Math.max(0, (this.balance[currency] || 0) - amount);

  return this.addTransaction({
    type: 'refund',
    amount: -amount,
    currency,
    description: `Commission refunded for order ${metadata.orderId || 'N/A'}`,
    status: 'completed',
    ...metadata,
  });
};

platformWalletSchema.methods.getTotalBalance = function () {
  return {
    ZAR: (this.balance.ZAR || 0) + (this.escrowHeld.ZAR || 0),
    USD: (this.balance.USD || 0) + (this.escrowHeld.USD || 0),
    EUR: (this.balance.EUR || 0) + (this.escrowHeld.EUR || 0),
  };
};

platformWalletSchema.methods.getAvailableBalance = function () {
  return {
    ZAR: this.balance.ZAR || 0,
    USD: this.balance.USD || 0,
    EUR: this.balance.EUR || 0,
  };
};

// Static method to get or create the platform wallet
platformWalletSchema.statics.getPlatformWallet = async function () {
  let wallet = await this.findOne({});

  if (!wallet) {
    wallet = await this.create({
      balance: { ZAR: 0, USD: 0, EUR: 0 },
      escrowHeld: { ZAR: 0, USD: 0, EUR: 0 },
      totalCommissions: { ZAR: 0, USD: 0, EUR: 0 },
      transactions: [],
      stats: {
        totalOrders: 0,
        totalRevenue: { ZAR: 0, USD: 0, EUR: 0 },
        monthlyRevenue: new Map(),
        averageOrderValue: { ZAR: 0, USD: 0, EUR: 0 },
      },
    });
  }

  return wallet;
};

// Indexes
platformWalletSchema.index({ 'transactions.createdAt': -1 });
platformWalletSchema.index({ 'transactions.orderId': 1 });
platformWalletSchema.index({ 'transactions.type': 1 });

module.exports = mongoose.model('PlatformWallet', platformWalletSchema);
