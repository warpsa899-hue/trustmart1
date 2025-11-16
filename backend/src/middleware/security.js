const rateLimit = require('express-rate-limit');
const { validationResult } = require('express-validator');
const helmet = require('helmet');
const xss = require('xss-clean');
const hpp = require('hpp');

// Rate limiting configuration
const createRateLimiter = (windowMs, max, message) => {
  return rateLimit({
    windowMs,
    max,
    message: { 
      status: 'error', 
      message: message || 'Too many requests from this IP, please try again later.' 
    },
    standardHeaders: true,
    legacyHeaders: false
  });
};

// Standard API rate limiter - 100 requests per 15 minutes
const apiLimiter = createRateLimiter(15 * 60 * 1000, 100);

// More strict rate limiter for auth routes - 5 requests per minute
const authLimiter = createRateLimiter(60 * 1000, 5, 'Too many login attempts, please try again later.');

// Strict rate limiter for password reset - 3 requests per hour
const passwordResetLimiter = createRateLimiter(60 * 60 * 1000, 3, 'Too many password reset attempts, please try again later.');

// Input validation middleware
const validateInput = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ 
      status: 'error', 
      errors: errors.array().map(err => ({ field: err.param, message: err.msg }))
    });
  }
  next();
};

// Security headers middleware using helmet
const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'", "*.stripe.com"],
      styleSrc: ["'self'", "'unsafe-inline'", "fonts.googleapis.com"],
      imgSrc: ["'self'", "data:", "*.cloudinary.com"],
      connectSrc: ["'self'", "*.stripe.com", "*.cloudinary.com"],
      fontSrc: ["'self'", "fonts.gstatic.com"],
      objectSrc: ["'none'"],
      upgradeInsecureRequests: [],
    },
  },
  crossOriginEmbedderPolicy: false, // For Cloudinary and other external resources
});

// Prevent parameter pollution
const parameterPollution = hpp({
  whitelist: [
    'price', 'rating', 'category', 'sort', 'fields', 'page', 'limit'
  ]
});

// Sanitize user input against XSS
const sanitizeXss = xss();

module.exports = {
  apiLimiter,
  authLimiter,
  passwordResetLimiter,
  validateInput,
  securityHeaders,
  parameterPollution,
  sanitizeXss
};