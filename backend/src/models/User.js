// src/models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'vendor', 'admin'],
      default: 'user',
    },
    phone: String,
    avatar: String,
    dateOfBirth: Date,
    isActive: {
      type: Boolean,
      default: true,
    },
    lastLoginAt: Date,
    shippingAddresses: [
      {
        fullName: String,
        street: String,
        city: String,
        state: String,
        postalCode: String,
        country: {
          type: String,
          default: 'South Africa',
        },
        isDefault: {
          type: Boolean,
          default: false,
        },
      },
    ],
    walletBalance: {
      type: Number,
      default: 0,
      min: 0,
    },
    notificationPreferences: {
      email: {
        type: Boolean,
        default: true
      },
      push: {
        type: Boolean,
        default: true
      },
      sms: {
        type: Boolean,
        default: false
      },
      marketing: {
        type: Boolean,
        default: true
      }
    },
    security: {
      twoFactorEnabled: {
        type: Boolean,
        default: false
      },
      twoFactorMethod: {
        type: String,
        enum: ['app', 'sms', null],
        default: null
      },
      twoFactorSecret: {
        type: String,
        select: false
      },
      loginAttempts: {
        type: Number,
        default: 0
      },
      lockUntil: Date
    },
    activityLog: [{
      type: {
        type: String,
        enum: ['login', 'logout', 'password_change', 'profile_update', 'order_placed', 'payment_made']
      },
      timestamp: {
        type: Date,
        default: Date.now
      },
      ipAddress: String,
      device: String,
      location: String
    }],
    deactivatedAt: Date,
    passwordResetToken: String,
    passwordResetExpires: Date,
  },
  {
    timestamps: true,
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (this.isModified('passwordHash')) {
    this.passwordHash = await bcrypt.hash(this.passwordHash, 12);
  }
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.passwordHash);
};

// Create password reset token
userSchema.methods.createPasswordResetToken = function () {
  const crypto = require('crypto');
  const resetToken = crypto.randomBytes(32).toString('hex');

  this.passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');

  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

  return resetToken;
};

module.exports = mongoose.model('User', userSchema);
