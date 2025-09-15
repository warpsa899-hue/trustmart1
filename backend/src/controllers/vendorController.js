// src/controllers/vendorController.js
const Vendor = require('../models/Vendor');
const Product = require('../models/Product');
const stripeService = require('../services/stripeService');

// List vendors with filters
exports.list = async (req, res) => {
  try {
    const { search, status, sort } = req.query;
    const query = {};

    if (search) {
      query.$or = [{ name: new RegExp(search, 'i') }, { description: new RegExp(search, 'i') }];
    }

    if (status) {
      query.status = status;
    }

    const sortOptions = {
      name_asc: { name: 1 },
      name_desc: { name: -1 },
      created_at: { createdAt: -1 },
    };

    const vendors = await Vendor.find(query).sort(sortOptions[sort] || { createdAt: -1 });

    res.json({ vendors });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get vendor by slug
exports.getBySlug = async (req, res) => {
  try {
    const vendor = await Vendor.findOne({ slug: req.params.slug });
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    res.json({ vendor });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get vendor's products with filters
exports.getProducts = async (req, res) => {
  try {
    const { slug } = req.params;
    const { search, category, minPrice, maxPrice } = req.query;

    const vendor = await Vendor.findOne({ slug });
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    const query = { vendor: vendor._id };

    if (search) {
      query.name = new RegExp(search, 'i');
    }
    if (category) {
      query.category = category;
    }
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = Number(minPrice);
      if (maxPrice) query.price.$lte = Number(maxPrice);
    }

    const products = await Product.find(query);
    res.json({ products });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Create vendor
exports.create = async (req, res) => {
  try {
    const { name, description, contactEmail, contactPhone, address, businessType, taxNumber } =
      req.body;

    const vendor = new Vendor({
      name,
      description,
      contactEmail,
      contactPhone,
      address,
      businessType,
      taxNumber,
      ownerId: req.user?.id,
    });

    await vendor.save();

    // Create Stripe Connect account for the vendor
    try {
      const stripeAccount = await stripeService.createConnectAccount({
        name: vendor.name,
        description: vendor.description,
        contactEmail: vendor.contactEmail,
      });

      vendor.stripeAccountId = stripeAccount.id;
      await vendor.save();

      console.log('Stripe Connect account created:', stripeAccount.id);
    } catch (stripeError) {
      console.error('Failed to create Stripe account:', stripeError.message);
      // Don't fail vendor creation if Stripe fails
    }

    res.status(201).json({ vendor });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Get vendor by ID
exports.get = async (req, res) => {
  try {
    const vendor = await Vendor.findById(req.params.id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    res.json({ vendor });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Update vendor
exports.update = async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    res.json({ vendor });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Delete vendor
exports.remove = async (req, res) => {
  try {
    const vendor = await Vendor.findByIdAndDelete(req.params.id);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }
    res.json({ message: 'Vendor deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
