// src/controllers/productController.js
const mongoose = require('mongoose');
const { validationResult } = require('express-validator');
const Product = require('../models/Product');
const Vendor = require('../models/Vendor');

// List products with filtering and pagination
exports.list = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 25,
      search,
      category,
      minPrice,
      maxPrice,
      vendorId,
      status = 'active',
    } = req.query;

    const query = { status };

    // Search filter
    if (search) {
      query.$or = [{ name: new RegExp(search, 'i') }, { description: new RegExp(search, 'i') }];
    }

    // Category filter
    if (category) {
      query.category = category;
    }

    // Price range filter
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    // Vendor filter
    if (vendorId) {
      query.vendor = vendorId;
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [products, total] = await Promise.all([
      Product.find(query)
        .populate('vendor', 'name slug')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit))
        .lean(),
      Product.countDocuments(query),
    ]);

    res.json({
      products,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get single product
exports.get = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    const product = await Product.findById(id)
      .populate('vendor', 'name slug description contactEmail')
      .lean();

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({ product });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create new product
exports.create = async (req, res) => {
  try {
    const { name, description, price, category, images, stock } = req.body;

    // Find vendor owned by current user
    const vendor = await Vendor.findOne({ ownerId: req.user.id });
    if (!vendor) {
      return res.status(400).json({ message: 'You must be a vendor to create products' });
    }

    // Parse images if provided as string
    let imageUrls = [];
    if (images) {
      if (typeof images === 'string') {
        imageUrls = images
          .split(',')
          .map((url) => url.trim())
          .filter((url) => url);
      } else if (Array.isArray(images)) {
        imageUrls = images;
      }
    }

    const product = new Product({
      name,
      description,
      price: parseFloat(price),
      category,
      images: imageUrls,
      stock: parseInt(stock) || 0,
      stockQty: parseInt(stock) || 0, // Keep both for compatibility
      vendor: vendor._id,
      status: parseInt(stock) > 0 ? 'active' : 'out_of_stock',
    });

    await product.save();

    // Populate vendor info before sending response
    await product.populate('vendor', 'name slug');

    res.status(201).json({
      message: 'Product created successfully',
      product,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Validation error',
        errors: Object.values(error.errors).map((e) => e.message),
      });
    }
    res.status(500).json({ message: error.message });
  }
};

// Update product
exports.update = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, category, images, stock } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    // Find product and verify ownership
    const product = await Product.findById(id).populate('vendor');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.vendor.ownerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to update this product' });
    }

    // Parse images if provided as string
    let imageUrls = product.images;
    if (images !== undefined) {
      if (typeof images === 'string') {
        imageUrls = images
          .split(',')
          .map((url) => url.trim())
          .filter((url) => url);
      } else if (Array.isArray(images)) {
        imageUrls = images;
      } else {
        imageUrls = [];
      }
    }

    // Update fields
    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (price !== undefined) product.price = parseFloat(price);
    if (category !== undefined) product.category = category;
    if (images !== undefined) product.images = imageUrls;
    if (stock !== undefined) {
      product.stock = parseInt(stock);
      product.stockQty = parseInt(stock); // Keep both for compatibility
      product.status = parseInt(stock) > 0 ? 'active' : 'out_of_stock';
    }

    product.updatedAt = new Date();
    await product.save();

    res.json({
      message: 'Product updated successfully',
      product,
    });
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        message: 'Validation error',
        errors: Object.values(error.errors).map((e) => e.message),
      });
    }
    res.status(500).json({ message: error.message });
  }
};

// Delete product
exports.remove = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: 'Invalid product ID' });
    }

    // Find product and verify ownership
    const product = await Product.findById(id).populate('vendor');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.vendor.ownerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this product' });
    }

    await Product.findByIdAndDelete(id);

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
