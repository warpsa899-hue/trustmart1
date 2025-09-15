// src/models/Wallet.js
const mongoose = require('mongoose');

const { Schema } = mongoose;

const WalletSchema = new Schema(
  {
    ownerType: {
      type: String,
      enum: ['user', 'vendor', 'admin'],
      required: true,
      index: true,
    },
    ownerId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    currency: {
      type: String,
      default: 'ZAR',
      uppercase: true,
      enum: ['ZAR', 'USD', 'EUR'],
    },
    balance: {
      type: Number,
      default: 0,
      min: 0,
      get: (val) => Math.round(val * 100) / 100,
      set: (val) => Math.round(val * 100) / 100,
    },

    // Status and limits
    isActive: { type: Boolean, default: true, index: true },
    isFrozen: { type: Boolean, default: false },
    dailyLimit: { type: Number, default: 50000 },
    monthlyLimit: { type: Number, default: 500000 },

    // Usage tracking
    dailySpent: { type: Number, default: 0 },
    monthlySpent: { type: Number, default: 0 },
    lastResetDate: { type: Date, default: Date.now },

    // Metadata
    notes: { type: String },
  },
  {
    timestamps: true,
    toJSON: { getters: true },
    toObject: { getters: true },
  }
);

// Compound unique index
WalletSchema.index({ ownerType: 1, ownerId: 1 }, { unique: true });
WalletSchema.index({ ownerType: 1, balance: 1 });

// Virtual for formatted balance
WalletSchema.virtual('formattedBalance').get(function () {
  return `${this.currency} ${this.balance.toFixed(2)}`;
});

// Instance methods
WalletSchema.methods.canDebit = function (amount) {
  return this.balance >= amount && this.isActive && !this.isFrozen;
};

WalletSchema.methods.credit = function (amount) {
  if (amount <= 0) throw new Error('Credit amount must be positive');
  this.balance += amount;
  return this;
};

WalletSchema.methods.debit = function (amount) {
  if (amount <= 0) throw new Error('Debit amount must be positive');
  if (!this.canDebit(amount)) throw new Error('Insufficient balance or wallet restrictions');
  this.balance -= amount;
  return this;
};

// Static methods
WalletSchema.statics.createForOwner = async function (ownerType, ownerId, currency = 'ZAR') {
  try {
    const wallet = await this.create({
      ownerType,
      ownerId,
      currency,
      balance: 0,
    });
    return wallet;
  } catch (err) {
    if (err.code === 11000) {
      return await this.findOne({ ownerType, ownerId });
    }
    throw err;
  }
};

WalletSchema.statics.findOrCreateForOwner = async function (ownerType, ownerId, currency = 'ZAR') {
  let wallet = await this.findOne({ ownerType, ownerId });
  if (!wallet) {
    wallet = await this.createForOwner(ownerType, ownerId, currency);
  }
  return wallet;
};

WalletSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Wallet', WalletSchema);
