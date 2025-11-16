
const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const {
  getFavourites,
  addFavourite,
  removeFavourite,
  mergeFavourites,
} = require('../controllers/favouriteController');
const { protect } = require('../middleware/authMiddleware');
const { optionalAuth } = require('../middleware/optionalAuth');

// @route   GET api/favourites
// @desc    Get user's favourites
// @access  Public (works for both guests and logged-in users)
router.get('/', optionalAuth, getFavourites);

// @route   POST api/favourites
// @desc    Add product to favourites
// @access  Public (works for both guests and logged-in users)
router.post(
  '/',
  [optionalAuth, [body('productId', 'Product ID is required').not().isEmpty()]],
  addFavourite
);

// @route   DELETE api/favourites/:productId
// @desc    Remove product from favourites
// @access  Public (works for both guests and logged-in users)
router.delete('/:productId', optionalAuth, removeFavourite);

// @route   POST api/favourites/merge
// @desc    Merge guest favourites with user's DB favourites
// @access  Private
router.post(
  '/merge',
  [protect, [body('guestProductIds', 'Guest product IDs must be an array').isArray()]],
  mergeFavourites
);

module.exports = router;
