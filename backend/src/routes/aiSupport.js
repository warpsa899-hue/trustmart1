const express = require('express');
const router = express.Router();
const { getAIResponse } = require('../controllers/aiSupportController');
const { protect } = require('../middleware/optionalAuth');

// Protect all AI support routes
router.use(protect);

// AI Support endpoint
router.post('/query', getAIResponse);

module.exports = router;
