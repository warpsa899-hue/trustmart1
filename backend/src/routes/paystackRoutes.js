const express = require('express');
const router = express.Router();
const paystackController = require('../controllers/paystackController');
const { auth } = require('../middleware/auth');

// Initialize payment
router.post('/initialize', auth, paystackController.initializePayment);

// Verify payment
router.get('/verify/:reference', paystackController.verifyPayment);

// Webhook for payment events
router.post('/webhook', paystackController.handleWebhook);

module.exports = router;