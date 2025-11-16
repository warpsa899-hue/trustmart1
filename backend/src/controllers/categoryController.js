const Category = require('../models/Category');
const { catchAsync } = require('../utils/errorHandlers');

/**
 * Get all categories
 */
exports.getAllCategories = catchAsync(async (req, res) => {
  const categories = await Category.find().sort('name');
  
  res.status(200).json({
    status: 'success',
    results: categories.length,
    data: {
      categories
    }
  });
});

/**
 * Get category by ID
 */
exports.getCategoryById = catchAsync(async (req, res) => {
  const category = await Category.findById(req.params.id);
  
  if (!category) {
    return res.status(404).json({
      status: 'error',
      message: 'Category not found'
    });
  }
  
  res.status(200).json({
    status: 'success',
    data: {
      category
    }
  });
});

/**
 * Create new category
 */
exports.createCategory = catchAsync(async (req, res) => {
  const { name, description, parent, image } = req.body;
  
  const category = await Category.create({
    name,
    description,
    parent,
    image
  });
  
  res.status(201).json({
    status: 'success',
    data: {
      category
    }
  });
});

/**
 * Update category
 */
exports.updateCategory = catchAsync(async (req, res) => {
  const { name, description, parent, image } = req.body;
  
  const category = await Category.findByIdAndUpdate(
    req.params.id,
    {
      name,
      description,
      parent,
      image
    },
    {
      new: true,
      runValidators: true
    }
  );
  
  if (!category) {
    return res.status(404).json({
      status: 'error',
      message: 'Category not found'
    });
  }
  
  res.status(200).json({
    status: 'success',
    data: {
      category
    }
  });
});

/**
 * Delete category
 */
exports.deleteCategory = catchAsync(async (req, res) => {
  const category = await Category.findByIdAndDelete(req.params.id);
  
  if (!category) {
    return res.status(404).json({
      status: 'error',
      message: 'Category not found'
    });
  }
  
  res.status(200).json({
    status: 'success',
    message: 'Category deleted successfully'
  });
});