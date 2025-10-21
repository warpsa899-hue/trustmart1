const express = require('express');
const router = express.Router();
const { chat, getSuggestions, getAIResponse } = require('../controllers/aiSupportController');
const { protect } = require('../middleware/optionalAuth');
const { aiLimiter } = require('../middlewares/rateLimitHandler');

// Apply AI rate limiter to all routes
router.use(aiLimiter);

// Optional authentication for AI routes
router.use(protect);

// AI Support endpoints
router.post('/chat', chat);
router.get('/suggestions', getSuggestions);
router.post('/query', getAIResponse);

module.exports = router;
