// src/middlewares/authGuard.js
const jwt = require('jsonwebtoken');
const User = require('../models/User');

module.exports = async function authGuard(req, res, next) {
  try {
    const auth = req.headers.authorization || req.headers.Authorization;

    if (!auth || !auth.startsWith('Bearer ')) {
      return res
        .status(401)
        .json({ message: 'Unauthorized: missing or invalid Authorization header' });
    }

    const token = auth.slice(7); // Remove 'Bearer ' prefix

    if (!token) {
      return res.status(401).json({ message: 'Unauthorized: no token provided' });
    }

    // Verify JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Check if user still exists and is active
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) {
      return res.status(401).json({ message: 'Unauthorized: user not found or inactive' });
    }

    // Attach user to request object
    req.user = {
      id: user._id,
      email: user.email,
      role: user.role,
      name: user.name,
    };

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ message: 'Unauthorized: invalid token' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Unauthorized: token expired' });
    }

    console.error('Auth middleware error:', error);
    return res.status(500).json({ message: 'Internal server error during authentication' });
  }
};
