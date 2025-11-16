const User = require('../models/User');
const { catchAsync } = require('../utils/errorHandlers');

/**
 * Get user profile
 */
exports.getUserProfile = catchAsync(async (req, res) => {
  const user = await User.findById(req.user.id).select('-passwordHash -passwordResetToken -passwordResetExpires');
  
  if (!user) {
    return res.status(404).json({
      status: 'error',
      message: 'User not found'
    });
  }
  
  res.status(200).json({
    status: 'success',
    data: {
      user
    }
  });
});

/**
 * Update user profile
 */
exports.updateUserProfile = catchAsync(async (req, res) => {
  const { name, phone, dateOfBirth } = req.body;
  
  // Only allow specific fields to be updated
  const updateData = {};
  if (name) updateData.name = name;
  if (phone) updateData.phone = phone;
  if (dateOfBirth) updateData.dateOfBirth = dateOfBirth;
  
  const user = await User.findByIdAndUpdate(
    req.user.id,
    updateData,
    {
      new: true,
      runValidators: true
    }
  ).select('-passwordHash -passwordResetToken -passwordResetExpires');
  
  res.status(200).json({
    status: 'success',
    data: {
      user
    }
  });
});

/**
 * Get user shipping addresses
 */
exports.getShippingAddresses = catchAsync(async (req, res) => {
  const user = await User.findById(req.user.id).select('shippingAddresses');
  
  res.status(200).json({
    status: 'success',
    data: {
      addresses: user.shippingAddresses || []
    }
  });
});

/**
 * Add shipping address
 */
exports.addShippingAddress = catchAsync(async (req, res) => {
  const { street, city, state, postalCode, country, isDefault } = req.body;
  
  const user = await User.findById(req.user.id);
  
  const newAddress = {
    street,
    city,
    state,
    postalCode,
    country,
    isDefault: isDefault || false
  };
  
  // If this is the first address or marked as default, update other addresses
  if (isDefault || user.shippingAddresses.length === 0) {
    user.shippingAddresses.forEach(addr => {
      addr.isDefault = false;
    });
    newAddress.isDefault = true;
  }
  
  user.shippingAddresses.push(newAddress);
  await user.save();
  
  res.status(201).json({
    status: 'success',
    data: {
      address: newAddress
    }
  });
});

/**
 * Update shipping address
 */
exports.updateShippingAddress = catchAsync(async (req, res) => {
  const { addressId } = req.params;
  const { street, city, state, postalCode, country, isDefault } = req.body;
  
  const user = await User.findById(req.user.id);
  
  const addressIndex = user.shippingAddresses.findIndex(
    addr => addr._id.toString() === addressId
  );
  
  if (addressIndex === -1) {
    return res.status(404).json({
      status: 'error',
      message: 'Address not found'
    });
  }
  
  // Update address fields
  if (street) user.shippingAddresses[addressIndex].street = street;
  if (city) user.shippingAddresses[addressIndex].city = city;
  if (state) user.shippingAddresses[addressIndex].state = state;
  if (postalCode) user.shippingAddresses[addressIndex].postalCode = postalCode;
  if (country) user.shippingAddresses[addressIndex].country = country;
  
  // Handle default address logic
  if (isDefault) {
    user.shippingAddresses.forEach((addr, index) => {
      addr.isDefault = index === addressIndex;
    });
  }
  
  await user.save();
  
  res.status(200).json({
    status: 'success',
    data: {
      address: user.shippingAddresses[addressIndex]
    }
  });
});

/**
 * Delete shipping address
 */
exports.deleteShippingAddress = catchAsync(async (req, res) => {
  const { addressId } = req.params;
  
  const user = await User.findById(req.user.id);
  
  const addressIndex = user.shippingAddresses.findIndex(
    addr => addr._id.toString() === addressId
  );
  
  if (addressIndex === -1) {
    return res.status(404).json({
      status: 'error',
      message: 'Address not found'
    });
  }
  
  const wasDefault = user.shippingAddresses[addressIndex].isDefault;
  
  // Remove the address
  user.shippingAddresses.splice(addressIndex, 1);
  
  // If the removed address was the default and we have other addresses,
  // make the first one the default
  if (wasDefault && user.shippingAddresses.length > 0) {
    user.shippingAddresses[0].isDefault = true;
  }
  
  await user.save();
  
  res.status(200).json({
    status: 'success',
    message: 'Address deleted successfully'
  });
});