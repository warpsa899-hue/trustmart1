
const mongoose = require('mongoose');

const FavouriteSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true, // Each user has one favourite list
  },
  products: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
  }],
}, { timestamps: true });

// Index for faster user lookups
FavouriteSchema.index({ user: 1 });

module.exports = mongoose.model('Favourite', FavouriteSchema);
