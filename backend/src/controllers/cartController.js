// src/controllers/cartController.js
const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// GET /cart - fetch current user's cart
exports.getCart = async (req, res) =>
  // req.user may exist if authGuard used
  res.json({ cart: { items: [], subtotal: 0 }, message: 'Cart fetched (stub)' });

// POST /cart/items - add product to cart
exports.addItem = async (req, res) => {
  const { productId, qty } = req.body || {};
  if (!productId || !qty) return res.status(400).json({ message: 'productId and qty required' });
  return res.json({ message: 'Item added to cart (stub)', item: { productId, qty } });
};

// PUT /cart/items/:id - update quantity
exports.updateItem = async (req, res) => {
  const { id } = req.params;
  const { qty } = req.body || {};
  if (!qty) return res.status(400).json({ message: 'qty required' });
  return res.json({ message: `Cart item ${id} updated (stub)`, item: { id, qty } });
};

// DELETE /cart/items/:id - remove item from cart
exports.removeItem = async (req, res) => {
  const { id } = req.params;
  return res.json({ message: `Cart item ${id} removed (stub)` });
};

// DELETE /cart - clear entire cart
exports.clearCart = async (req, res) => res.json({ message: 'Cart cleared (stub)' });
