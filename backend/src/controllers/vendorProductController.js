// src/controllers/vendorProductController.js
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Vendor = require('../models/Vendor');

// Get all products for a vendor
exports.list = async (req, res) => {
  try {
    const { vendorId } = req.params;
    const {
      page = 1,
      limit = 25,
      search,
      category,
      minPrice,
      maxPrice,
      status = 'active',
    } = req.query;

    // Validate vendorId
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ message: 'Invalid vendor ID' });
    }

    // Verify vendor exists
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const query = { vendor: vendorId, status };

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

// Get single product by ID within vendor context
exports.get = async (req, res) => {
  try {
    const { vendorId, productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(vendorId) || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid vendor or product ID' });
    }

    const product = await Product.findOne({ _id: productId, vendor: vendorId })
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

// Create new product for a vendor
exports.create = async (req, res) => {
  try {
    const { vendorId } = req.params;
    const { name, title, description, price, category, images, stock } = req.body;

    // Validate vendorId
    if (!mongoose.Types.ObjectId.isValid(vendorId)) {
      return res.status(400).json({ message: 'Invalid vendor ID' });
    }

    // Verify vendor exists and user owns it
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    // Convert both to strings for comparison since ownerId is stored as string but req.user.id is ObjectId
    if (vendor.ownerId !== req.user.id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to create products for this vendor' });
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
      name: name || title, // Support both name and title fields
      title: title || name,
      description,
      price: parseFloat(price),
      category,
      images: imageUrls,
      stock: parseInt(stock) || 0,
      stockQty: parseInt(stock) || 0, // Keep both for compatibility
      vendor: vendorId,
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

// Update product within vendor context
exports.update = async (req, res) => {
  try {
    const { vendorId, productId } = req.params;
    const { name, title, description, price, category, images, stock } = req.body;

    if (!mongoose.Types.ObjectId.isValid(vendorId) || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid vendor or product ID' });
    }

    // Find product and verify it belongs to the vendor
    const product = await Product.findOne({ _id: productId, vendor: vendorId }).populate('vendor');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Convert both to strings for comparison since ownerId is stored as string but req.user.id is ObjectId
    if (product.vendor.ownerId !== req.user.id.toString() && req.user.role !== 'admin') {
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
    if (name !== undefined) {
      product.name = name;
      product.title = name; // Keep both in sync
    }
    if (title !== undefined) {
      product.title = title;
      if (!name) product.name = title; // If only title provided, sync name
    }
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

// Delete product within vendor context
exports.remove = async (req, res) => {
  try {
    const { vendorId, productId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(vendorId) || !mongoose.Types.ObjectId.isValid(productId)) {
      return res.status(400).json({ message: 'Invalid vendor or product ID' });
    }

    // Find product and verify it belongs to the vendor
    const product = await Product.findOne({ _id: productId, vendor: vendorId }).populate('vendor');
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Convert both to strings for comparison since ownerId is stored as string but req.user.id is ObjectId
    if (product.vendor.ownerId !== req.user.id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this product' });
    }

    await Product.findByIdAndDelete(productId);

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
