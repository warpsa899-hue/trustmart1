// src/models/Transaction.js
const mongoose = require('mongoose');

const { Schema } = mongoose;

const TransactionSchema = new Schema(
  {
    wallet: {
      type: Schema.Types.ObjectId,
      ref: 'Wallet',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['fund', 'withdraw', 'hold', 'release', 'commission', 'refund', 'payment', 'payout'],
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      get: (val) => Math.round(val * 100) / 100,
      set: (val) => Math.round(val * 100) / 100,
    },
    currency: {
      type: String,
      default: 'ZAR',
      uppercase: true,
    },

    // Status tracking
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'cancelled'],
      default: 'completed',
      index: true,
    },

    // References
    orderId: {
      type: Schema.Types.ObjectId,
      ref: 'Order',
      sparse: true,
    },
    relatedTransactionId: {
      type: Schema.Types.ObjectId,
      ref: 'Transaction',
      sparse: true,
    },

    // Balance tracking
    balanceBefore: {
      type: Number,
      required: true,
      get: (val) => Math.round(val * 100) / 100,
      set: (val) => Math.round(val * 100) / 100,
    },
    balanceAfter: {
      type: Number,
      required: true,
      get: (val) => Math.round(val * 100) / 100,
      set: (val) => Math.round(val * 100) / 100,
    },

    // Metadata
    meta: {
      gateway: String,
      gatewayTransactionId: String,
      description: String,
      ipAddress: String,
      userAgent: String,
      notes: String,
      bankAccount: Schema.Types.Mixed,
    },

    // Fees (for future payment gateway integration)
    processingFee: { type: Number, default: 0 },
    gatewayFee: { type: Number, default: 0 },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
    toJSON: { getters: true },
    toObject: { getters: true },
  }
);

// Indexes
TransactionSchema.index({ wallet: 1, createdAt: -1 });
TransactionSchema.index({ wallet: 1, type: 1, createdAt: -1 });
TransactionSchema.index({ orderId: 1 }, { sparse: true });
TransactionSchema.index({ type: 1, status: 1 });

// Virtuals
TransactionSchema.virtual('formattedAmount').get(function () {
  const sign = this.amount >= 0 ? '+' : '';
  return `${sign}${this.currency} ${this.amount.toFixed(2)}`;
});

TransactionSchema.virtual('isCredit').get(function () {
  return this.amount > 0;
});

TransactionSchema.virtual('isDebit').get(function () {
  return this.amount < 0;
});

// Static method to create transaction with balance tracking
TransactionSchema.statics.createWithBalance = async function (
  walletId,
  transactionData,
  session = null
) {
  const Wallet = mongoose.model('Wallet');

  const wallet = await Wallet.findById(walletId).session(session);
  if (!wallet) {
    throw new Error('Wallet not found');
  }

  const balanceBefore = wallet.balance;
  let balanceAfter;
  const amount = Math.abs(transactionData.amount);

  // Apply balance change based on transaction type
  if (['fund', 'release', 'refund', 'payout'].includes(transactionData.type)) {
    balanceAfter = balanceBefore + amount;
    wallet.credit(amount);
  } else if (['withdraw', 'hold', 'commission', 'payment'].includes(transactionData.type)) {
    balanceAfter = balanceBefore - amount;
    wallet.debit(amount);
    transactionData.amount = -amount;
  } else {
    throw new Error(`Invalid transaction type: ${transactionData.type}`);
  }

  await wallet.save({ session });

  const transaction = await this.create(
    [
      {
        ...transactionData,
        wallet: walletId,
        currency: wallet.currency,
        balanceBefore,
        balanceAfter,
      },
    ],
    { session }
  );

  return transaction[0];
};

TransactionSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Transaction', TransactionSchema);
