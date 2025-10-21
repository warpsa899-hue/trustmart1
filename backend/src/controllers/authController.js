// src/controllers/authController.js
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const { validationResult } = require('express-validator');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const { createWalletForNewUser } = require('../utils/walletHelpers');
const emailService = require('../services/emailService');
const eventEmitter = require('../services/eventEmitter'); // NEW

const generateToken = (user) =>
  jwt.sign(
    {
      id: user._id,
      role: user.role,
      email: user.email,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );

exports.register = async (req, res, next) => {
  try {
    const { name, email, password, role = 'user' } = req.body;

    // Basic validation
    if (!name || !email || !password) {
      return res.status(422).json({
        message: 'Validation failed',
        errors: [{ field: 'name|email|password', message: 'Required' }],
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(422).json({
        message: 'Validation failed',
        errors: [{ field: 'email', message: 'Invalid email format' }],
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(422).json({
        message: 'Validation failed',
        errors: [{ field: 'email', message: 'Email already registered' }],
      });
    }

    // Create new user
    const user = new User({
      name,
      email,
      passwordHash: password,
      role,
    });

    await user.save();

    // Create wallet if needed
    try {
      if (createWalletForNewUser) {
        await createWalletForNewUser(user._id, role);
      }
    } catch (walletErr) {
      console.warn('Failed to create wallet for new user:', walletErr.message);
    }

    // Generate token
    const token = generateToken(user);

    // Return user without password
    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: userResponse,
    });
  } catch (err) {
    next(err);
  }
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(422).json({
        message: 'Validation failed',
        errors: [{ field: 'email|password', message: 'Required' }],
      });
    }

    // Find user and include password for comparison
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is inactive' });
    }

    // Verify password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Update last login
    user.lastLoginAt = new Date();
    await user.save();

    // Generate token
    const token = generateToken(user);

    // Return user without password
    const userResponse = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    };

    res.json({
      message: 'Login successful',
      token,
      user: userResponse,
    });
  } catch (err) {
    next(err);
  }
};

exports.getProfile = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user });
  } catch (err) {
    next(err);
  }
};

exports.updateProfile = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { name, email } = req.body;

    // Basic validation
    if (!name || !email) {
      return res.status(422).json({
        message: 'Validation failed',
        errors: [{ field: 'name|email', message: 'Required' }],
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(422).json({
        message: 'Validation failed',
        errors: [{ field: 'email', message: 'Invalid email format' }],
      });
    }

    // Check if email is already taken by another user
    const existingUser = await User.findOne({ email, _id: { $ne: userId } });
    if (existingUser) {
      return res.status(422).json({
        message: 'Validation failed',
        errors: [{ field: 'email', message: 'Email already in use' }],
      });
    }

    const user = await User.findByIdAndUpdate(
      userId,
      { name, email },
      { new: true, runValidators: true }
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.deleteAccount = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Don't allow admin accounts to be deleted through this endpoint
    if (user.role === 'admin') {
      return res.status(403).json({
        message: 'Admin accounts cannot be deleted through this endpoint',
      });
    }

    // If user is a vendor, also delete their vendor profile
    if (user.role === 'vendor') {
      await Vendor.findOneAndDelete({ userId: userId });
    }

    // Delete the user account
    await User.findByIdAndDelete(userId);

    // Emit event for cleanup (wallets, etc.)
    eventEmitter.emit('userDeleted', { userId, userRole: user.role });

    res.json({
      message: 'Account deleted successfully',
    });
  } catch (err) {
    next(err);
  }
};

exports.forgotPassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { email } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.json({
        message: 'If an account exists with this email, a password reset link has been sent',
      });
    }

    const resetToken = user.createPasswordResetToken();
    await user.save();

    const resetURL = `${process.env.FRONTEND_URL}/auth/reset-password?token=${resetToken}&email=${email}`;

    try {
      await emailService.sendPasswordResetEmail(user.email, user.name, resetURL);

      res.json({
        message: 'Password reset link sent to your email',
      });
    } catch (emailErr) {
      user.passwordResetToken = undefined;
      user.passwordResetExpires = undefined;
      await user.save();

      throw new Error('Failed to send email. Please try again later.');
    }
  } catch (err) {
    next(err);
  }
};

exports.resetPassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(422).json({ errors: errors.array() });
    }

    const { token, email, newPassword } = req.body;

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      email,
      passwordResetToken: hashedToken,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired reset token' });
    }

    user.passwordHash = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;
    await user.save();

    const jwtToken = generateToken(user);

    res.json({
      message: 'Password reset successful',
      token: jwtToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (err) {
    next(err);
  }
};

exports.changePassword = async (req, res, next) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { currentPassword, newPassword } = req.body;

    // Basic validation
    if (!currentPassword || !newPassword) {
      return res.status(422).json({
        message: 'Validation failed',
        errors: [{ field: 'currentPassword|newPassword', message: 'Required' }],
      });
    }

    if (newPassword.length < 6) {
      return res.status(422).json({
        message: 'Validation failed',
        errors: [{ field: 'newPassword', message: 'Password must be at least 6 characters' }],
      });
    }

    // Find user with password
    const user = await User.findById(userId).select('+passwordHash');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify current password
    const isPasswordValid = await user.comparePassword(currentPassword);
    if (!isPasswordValid) {
      return res.status(401).json({ 
        message: 'Current password is incorrect' 
      });
    }

    // Update password
    user.passwordHash = newPassword;
    await user.save();

    res.json({
      message: 'Password changed successfully',
    });
  } catch (err) {
    next(err);
  }
};
