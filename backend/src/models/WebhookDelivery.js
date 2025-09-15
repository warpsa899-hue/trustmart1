const mongoose = require('mongoose');

const { Schema } = mongoose;

const WebhookDeliverySchema = new Schema(
  {
    webhook: {
      type: Schema.Types.ObjectId,
      ref: 'Webhook',
      required: true,
      index: true,
    },
    eventType: {
      type: String,
      required: true,
      index: true,
    },
    eventId: {
      type: String,
      required: true,
      index: true,
    },
    payload: {
      type: Schema.Types.Mixed,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'delivered', 'failed', 'cancelled'],
      default: 'pending',
      index: true,
    },
    attemptCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    maxAttempts: {
      type: Number,
      required: true,
    },
    response: {
      statusCode: Number,
      headers: Schema.Types.Mixed,
      body: String,
      duration: Number,
    },
    error: {
      message: String,
      code: String,
      stack: String,
    },
    nextAttemptAt: {
      type: Date,
      index: true,
    },
    deliveredAt: {
      type: Date,
      index: true,
    },
    cancelledAt: {
      type: Date,
    },
    requestHeaders: {
      type: Schema.Types.Mixed,
    },
    signature: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

WebhookDeliverySchema.index({ webhook: 1, createdAt: -1 });
WebhookDeliverySchema.index({ status: 1, nextAttemptAt: 1 });
WebhookDeliverySchema.index({ eventType: 1, createdAt: -1 });

WebhookDeliverySchema.methods.markAsDelivered = function (response) {
  this.status = 'delivered';
  this.deliveredAt = new Date();
  this.response = response;
};

WebhookDeliverySchema.methods.markAsFailed = function (error, response = null) {
  this.status = 'failed';
  this.error = error;
  if (response) {
    this.response = response;
  }
};

WebhookDeliverySchema.methods.scheduleRetry = function () {
  if (this.attemptCount < this.maxAttempts) {
    const delayMinutes = 2 ** this.attemptCount;
    this.nextAttemptAt = new Date(Date.now() + delayMinutes * 60 * 1000);
    this.status = 'pending';
  } else {
    this.status = 'failed';
    this.nextAttemptAt = undefined;
  }
};

WebhookDeliverySchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('WebhookDelivery', WebhookDeliverySchema);
