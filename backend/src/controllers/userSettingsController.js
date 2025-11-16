const User = require('../models/User');
const catchAsync = require('../utils/catchAsync');
const AppError = require('../utils/appError');
const { hashPassword, comparePasswords } = require('../utils/auth');
const { sendEmail } = require('../utils/email');

/**
 * Update user profile information
 */
exports.updateProfile = catchAsync(async (req, res, next) => {
  const { name, email, phone, address } = req.body;
  const userId = req.user.id;

  // Check if email is being changed and if it's already in use
  if (email && email !== req.user.email) {
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return next(new AppError('Email already in use', 400));
    }
  }

  // Update user profile
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { 
      name, 
      email, 
      phone,
      address
    },
    { new: true, runValidators: true }
  ).select('-password');

  res.status(200).json({
    status: 'success',
    data: {
      user: updatedUser
    }
  });
});

/**
 * Change user password
 */
exports.changePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword, confirmPassword } = req.body;
  const userId = req.user.id;

  // Check if passwords match
  if (newPassword !== confirmPassword) {
    return next(new AppError('New passwords do not match', 400));
  }

  // Get user with password
  const user = await User.findById(userId).select('+password');

  // Verify current password
  const isPasswordCorrect = await comparePasswords(currentPassword, user.password);
  if (!isPasswordCorrect) {
    return next(new AppError('Current password is incorrect', 401));
  }

  // Update password
  user.password = await hashPassword(newPassword);
  await user.save();

  // Send email notification
  await sendEmail({
    to: user.email,
    subject: 'Password Changed Successfully',
    text: `Your password was changed successfully. If you did not make this change, please contact support immediately.`
  });

  res.status(200).json({
    status: 'success',
    message: 'Password updated successfully'
  });
});

/**
 * Update notification preferences
 */
exports.updateNotificationPreferences = catchAsync(async (req, res, next) => {
  const { emailNotifications, pushNotifications, smsNotifications, marketingEmails } = req.body;
  const userId = req.user.id;

  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { 
      notificationPreferences: {
        email: emailNotifications,
        push: pushNotifications,
        sms: smsNotifications,
        marketing: marketingEmails
      }
    },
    { new: true }
  );

  res.status(200).json({
    status: 'success',
    data: {
      notificationPreferences: updatedUser.notificationPreferences
    }
  });
});

/**
 * Enable two-factor authentication
 */
exports.enableTwoFactorAuth = catchAsync(async (req, res, next) => {
  const userId = req.user.id;
  
  // Generate 2FA secret and QR code (implementation would depend on 2FA library)
  // For this example, we'll just update the user record
  
  const updatedUser = await User.findByIdAndUpdate(
    userId,
    { 
      security: {
        twoFactorEnabled: true,
        twoFactorMethod: 'app' // or 'sms', etc.
      }
    },
    { new: true }
  );

  res.status(200).json({
    status: 'success',
    message: 'Two-factor authentication enabled successfully',
    data: {
      twoFactorEnabled: updatedUser.security.twoFactorEnabled,
      twoFactorMethod: updatedUser.security.twoFactorMethod
    }
  });
});

/**
 * Disable two-factor authentication
 */
exports.disableTwoFactorAuth = catchAsync(async (req, res, next) => {
  const { password } = req.body;
  const userId = req.user.id;

  // Verify password
  const user = await User.findById(userId).select('+password');
  const isPasswordCorrect = await comparePasswords(password, user.password);
  
  if (!isPasswordCorrect) {
    return next(new AppError('Password is incorrect', 401));
  }

  // Disable 2FA
  await User.findByIdAndUpdate(
    userId,
    { 
      security: {
        twoFactorEnabled: false,
        twoFactorMethod: null
      }
    }
  );

  res.status(200).json({
    status: 'success',
    message: 'Two-factor authentication disabled successfully'
  });
});

/**
 * Get account activity log
 */
exports.getAccountActivity = catchAsync(async (req, res, next) => {
  const userId = req.user.id;
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;

  // This would typically come from a separate ActivityLog collection
  // For this example, we'll return a mock response
  
  const activityLog = [
    {
      type: 'login',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
      ipAddress: '192.168.1.1',
      device: 'Chrome on Windows',
      location: 'New York, USA'
    },
    {
      type: 'password_change',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2),
      ipAddress: '192.168.1.1',
      device: 'Chrome on Windows',
      location: 'New York, USA'
    }
  ];

  res.status(200).json({
    status: 'success',
    results: activityLog.length,
    data: {
      activities: activityLog
    }
  });
});

/**
 * Delete user account
 */
exports.deleteAccount = catchAsync(async (req, res, next) => {
  const { password } = req.body;
  const userId = req.user.id;

  // Verify password
  const user = await User.findById(userId).select('+password');
  const isPasswordCorrect = await comparePasswords(password, user.password);
  
  if (!isPasswordCorrect) {
    return next(new AppError('Password is incorrect', 401));
  }

  // In a real application, you might want to:
  // 1. Soft delete the account
  // 2. Schedule hard deletion for later
  // 3. Anonymize user data
  // 4. Handle related data (orders, reviews, etc.)
  
  // For this example, we'll just mark the account as inactive
  await User.findByIdAndUpdate(
    userId,
    { 
      active: false,
      deactivatedAt: Date.now()
    }
  );

  // Send confirmation email
  await sendEmail({
    to: user.email,
    subject: 'Account Deactivation Confirmation',
    text: `Your account has been deactivated. If you wish to reactivate your account, please contact our support team.`
  });

  res.status(200).json({
    status: 'success',
    message: 'Account deactivated successfully'
  });
});