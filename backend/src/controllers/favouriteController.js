
const Favourite = require('../models/Favourite');
const Product = require('../models/Product');
const { validationResult } = require('express-validator');

// @desc    Get user's favourites
// @route   GET /api/favourites
// @access  Public (works for both guests and logged-in users)
const getFavourites = async (req, res) => {
  try {
    // If user is a guest, return empty array (frontend will use localStorage)
    if (req.isGuest) {
      return res.json({ products: [] });
    }
    
    // For logged-in users, get favourites from database
    const favourites = await Favourite.findOne({ user: req.user.id }).populate('products');
    if (!favourites) {
      return res.json({ products: [] });
    }
    res.json(favourites);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// @desc    Add a product to favourites
// @route   POST /api/favourites
// @access  Public (works for both guests and logged-in users)
const addFavourite = async (req, res) => {
  const { productId } = req.body;

  try {
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ msg: 'Product not found' });
    }

    // For guests, just confirm the product exists and return success
    // Frontend will handle storing in localStorage
    if (req.isGuest) {
      return res.json({ 
        success: true, 
        message: 'Product validated for guest favourites',
        productId
      });
    }

    // For logged-in users, store in database
    let favourites = await Favourite.findOne({ user: req.user.id });

    if (!favourites) {
      favourites = new Favourite({
        user: req.user.id,
        products: [productId],
      });
    } else {
      // Add product if it's not already in the list
      if (!favourites.products.includes(productId)) {
        favourites.products.push(productId);
      }
    }

    await favourites.save();
    const populatedFavourites = await Favourite.findById(favourites._id).populate('products');
    res.json(populatedFavourites);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// @desc    Remove a product from favourites
// @route   DELETE /api/favourites/:productId
// @access  Public (works for both guests and logged-in users)
const removeFavourite = async (req, res) => {
  const { productId } = req.params;

  try {
    // For guests, just confirm the product ID and return success
    // Frontend will handle removing from localStorage
    if (req.isGuest) {
      return res.json({ 
        success: true, 
        message: 'Product removed from guest favourites',
        productId
      });
    }

    // For logged-in users, remove from database
    const favourites = await Favourite.findOne({ user: req.user.id });

    if (favourites) {
      favourites.products = favourites.products.filter(
        (id) => id.toString() !== productId
      );
      await favourites.save();
    }
    
    const populatedFavourites = await Favourite.findOne({ user: req.user.id }).populate('products');
    res.json(populatedFavourites || { products: [] });
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

// @desc    Merge guest favourites with user favourites upon login
// @route   POST /api/favourites/merge
// @access  Private
const mergeFavourites = async (req, res) => {
  const { guestProductIds } = req.body;

  if (!Array.isArray(guestProductIds)) {
    return res.status(400).json({ msg: 'Invalid data format. guestProductIds must be an array.' });
  }

  try {
    let favourites = await Favourite.findOne({ user: req.user.id });

    if (!favourites) {
      favourites = new Favourite({
        user: req.user.id,
        products: [],
      });
    }

    // Use a Set to handle duplicates efficiently
    const productIds = new Set(favourites.products.map(p => p.toString()));
    guestProductIds.forEach(id => productIds.add(id));

    favourites.products = Array.from(productIds);

    await favourites.save();
    const populatedFavourites = await Favourite.findById(favourites._id).populate('products');
    res.json(populatedFavourites);
  } catch (err) {
    console.error(err.message);
    res.status(500).send('Server Error');
  }
};

module.exports = {
  getFavourites,
  addFavourite,
  removeFavourite,
  mergeFavourites,
};
