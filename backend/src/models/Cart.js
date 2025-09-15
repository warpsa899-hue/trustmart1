// src/models/Cart.js
const mongoose = require('mongoose');

const { Schema } = mongoose;

const CartItemSchema = new Schema(
  {
    product: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    qty: {
      type: Number,
      required: true,
      min: 1,
      default: 1,
    },
    addedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const CartSchema = new Schema(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    items: [CartItemSchema],

    // Session info for guest carts (future enhancement)
    sessionId: { type: String, sparse: true },

    // Cart metadata
    lastActivity: { type: Date, default: Date.now },

    // Saved for later items (future enhancement)
    savedItems: [CartItemSchema],
  },
  {
    timestamps: { createdAt: false, updatedAt: true },
  }
);

// Update lastActivity on save
CartSchema.pre('save', function (next) {
  this.lastActivity = new Date();
  next();
});

// Helper methods
CartSchema.methods.findItem = function (productId) {
  return this.items.find((item) => item.product.toString() === productId.toString());
};

CartSchema.methods.getTotalItems = function () {
  return this.items.reduce((total, item) => total + item.qty, 0);
};

CartSchema.methods.getTotalValue = async function () {
  await this.populate('items.product', 'price');
  return this.items.reduce((total, item) => total + item.product.price * item.qty, 0);
};

CartSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('Cart', CartSchema);
