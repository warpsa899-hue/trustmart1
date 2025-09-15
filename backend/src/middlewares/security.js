// src/middlewares/security.js
const rateLimit = require('express-rate-limit');

// Purpose-specific rate limits used in routes (auth, password reset)
const rateLimits = {
  auth: rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 50,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many auth requests, please try again later.' },
  }),
  passwordReset: rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 10,
    standardHeaders: true,
    legacyHeaders: false,
    message: { message: 'Too many password reset requests, please try again later.' },
  }),
};

module.exports = { rateLimits };
