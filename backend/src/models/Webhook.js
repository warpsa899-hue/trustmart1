const mongoose = require('mongoose');
const crypto = require('crypto');

const { Schema } = mongoose;

const WebhookSchema = new Schema(
  {
    owner: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    ownerType: {
      type: String,
      enum: ['user', 'vendor', 'admin'],
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    url: {
      type: String,
      required: true,
      validate: {
        validator(v) {
          return /^https?:\/\/.+/.test(v);
        },
        message: 'URL must be a valid HTTP/HTTPS URL',
      },
    },
    events: [
      {
        type: String,
        enum: [
          'order.created',
          'order.paid',
          'order.shipped',
          'order.delivered',
          'order.cancelled',
          'order.refunded',
          'escrow.released',
          'payment.confirmed',
          'payment.failed',
          'inventory.stock_low',
          'inventory.stock_out',
          'vendor.approved',
          'vendor.suspended',
          'user.registered',
          'product.created',
          'product.updated',
          'webhook.test',
        ],
        required: true,
      },
    ],
    secret: {
      type: String,
      required: true,
      default: () => crypto.randomBytes(32).toString('hex'),
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    headers: {
      type: Map,
      of: String,
      default: {},
    },
    timeout: {
      type: Number,
      default: 30000,
      min: 1000,
      max: 60000,
    },
    retryAttempts: {
      type: Number,
      default: 3,
      min: 0,
      max: 5,
    },
    stats: {
      totalDeliveries: { type: Number, default: 0 },
      successfulDeliveries: { type: Number, default: 0 },
      failedDeliveries: { type: Number, default: 0 },
      lastDeliveryAt: { type: Date },
      lastSuccessAt: { type: Date },
      lastFailureAt: { type: Date },
    },
  },
  {
    timestamps: true,
  }
);

WebhookSchema.index({ owner: 1, ownerType: 1 });
WebhookSchema.index({ isActive: 1, events: 1 });

WebhookSchema.methods.generateSignature = function (payload) {
  const payloadString = typeof payload === 'string' ? payload : JSON.stringify(payload);
  return crypto.createHmac('sha256', this.secret).update(payloadString, 'utf8').digest('hex');
};

WebhookSchema.methods.updateStats = function (success) {
  this.stats.totalDeliveries += 1;
  this.stats.lastDeliveryAt = new Date();

  if (success) {
    this.stats.successfulDeliveries += 1;
    this.stats.lastSuccessAt = new Date();
  } else {
    this.stats.failedDeliveries += 1;
    this.stats.lastFailureAt = new Date();
  }
};

WebhookSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret.__v;
    delete ret.secret; // Don't expose secret in JSON
    return ret;
  },
});

module.exports = mongoose.model('Webhook', WebhookSchema);
