const express = require('express');
const router = express.Router();
const paystackController = require('../controllers/paystackController');
const authGuard = require('../middlewares/authGuard');

// Initialize payment
router.post('/initialize', authGuard, paystackController.initializePayment);

// Verify payment
router.get('/verify/:reference', authGuard, paystackController.verifyPayment);

// Release escrow
router.post('/escrow/release/:orderId', authGuard, paystackController.releaseEscrow);

// Webhook (no authentication required)
router.post('/webhook', paystackController.handleWebhook);

module.exports = router;