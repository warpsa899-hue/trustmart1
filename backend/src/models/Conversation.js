const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const conversationSchema = new Schema(
  {
    participants: [{
      user: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true
      },
      role: {
        type: String,
        enum: ['user', 'vendor', 'admin'],
        required: true
      },
      unreadCount: {
        type: Number,
        default: 0
      },
      lastSeen: {
        type: Date,
        default: null
      }
    }],
    type: {
      type: String,
      enum: ['direct', 'order', 'support', 'vendor-application'],
      default: 'direct'
    },
    subject: {
      type: String,
      trim: true
    },
    lastMessage: {
      content: String,
      sender: {
        type: Schema.Types.ObjectId,
        ref: 'User'
      },
      timestamp: Date
    },
    relatedOrder: {
      type: Schema.Types.ObjectId,
      ref: 'Order'
    },
    relatedVendorApplication: {
      type: Schema.Types.ObjectId,
      ref: 'VendorApplication'
    },
    status: {
      type: String,
      enum: ['active', 'archived'],
      default: 'active'
    }
  },
  { timestamps: true }
);

// Indexes for faster queries
conversationSchema.index({ 'participants.user': 1 });
conversationSchema.index({ type: 1 });
conversationSchema.index({ status: 1 });
conversationSchema.index({ updatedAt: -1 });

const Conversation = mongoose.model('Conversation', conversationSchema);

module.exports = Conversation;