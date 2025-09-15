const express = require('express');

const router = express.Router();
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const stripeService = require('../services/stripeService');
const authGuard = require('../middlewares/authGuard');
const Vendor = require('../models/Vendor');
const Order = require('../models/Order');

/**
 * @swagger
 * tags:
 *   name: Stripe
 *   description: Stripe payment and Connect integration
 */

/**
 * @swagger
 * /stripe/create-payment-intent:
 *   post:
 *     tags: [Stripe]
 *     summary: Create payment intent for escrow payment
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount, currency, vendorId, orderId]
 *             properties:
 *               amount:
 *                 type: number
 *               currency:
 *                 type: string
 *                 enum: [ZAR, USD, EUR]
 *               vendorId:
 *                 type: string
 *               orderId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment intent created
 *       400:
 *         description: Bad request
 *       404:
 *         description: Vendor not found
 */
router.post('/create-payment-intent', authGuard, async (req, res) => {
  try {
    const { amount, currency, vendorId, orderId } = req.body;

    // Validate required fields
    if (!amount || !currency || !vendorId || !orderId) {
      return res.status(400).json({
        message: 'Missing required fields: amount, currency, vendorId, orderId',
      });
    }

    // Find vendor and check if they have Stripe account
    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    if (!vendor.stripeAccountId) {
      return res.status(400).json({
        message: 'Vendor has not set up payment processing',
      });
    }

    // Create payment intent
    const paymentIntent = await stripeService.createPaymentIntent(
      amount,
      currency,
      vendor.stripeAccountId,
      orderId,
      {
        userId: req.user.id,
        vendorId: vendor._id.toString(),
      }
    );

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    });
  } catch (error) {
    console.error('Error creating payment intent:', error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * @swagger
 * /stripe/capture-payment:
 *   post:
 *     tags: [Stripe]
 *     summary: Capture payment (release escrow)
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [paymentIntentId]
 *             properties:
 *               paymentIntentId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Payment captured
 */
router.post('/capture-payment', authGuard, async (req, res) => {
  try {
    const { paymentIntentId } = req.body;

    if (!paymentIntentId) {
      return res.status(400).json({ message: 'Payment intent ID is required' });
    }

    const paymentIntent = await stripeService.capturePayment(paymentIntentId);

    res.json({
      message: 'Payment captured successfully',
      paymentIntent: {
        id: paymentIntent.id,
        status: paymentIntent.status,
        amount: paymentIntent.amount / 100,
      },
    });
  } catch (error) {
    console.error('Error capturing payment:', error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * @swagger
 * /stripe/refund-payment:
 *   post:
 *     tags: [Stripe]
 *     summary: Create refund
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [paymentIntentId]
 *             properties:
 *               paymentIntentId:
 *                 type: string
 *               amount:
 *                 type: number
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Refund created
 */
router.post('/refund-payment', authGuard, async (req, res) => {
  try {
    const { paymentIntentId, amount, reason } = req.body;

    if (!paymentIntentId) {
      return res.status(400).json({ message: 'Payment intent ID is required' });
    }

    const refund = await stripeService.createRefund(paymentIntentId, amount, reason);

    res.json({
      message: 'Refund created successfully',
      refund: {
        id: refund.id,
        amount: refund.amount / 100,
        status: refund.status,
      },
    });
  } catch (error) {
    console.error('Error creating refund:', error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * @swagger
 * /stripe/account-link:
 *   post:
 *     tags: [Stripe]
 *     summary: Create account link for vendor onboarding
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [vendorId]
 *             properties:
 *               vendorId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Account link created
 */
router.post('/account-link', authGuard, async (req, res) => {
  try {
    const { vendorId } = req.body;

    if (!vendorId) {
      return res.status(400).json({ message: 'Vendor ID is required' });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    if (!vendor.stripeAccountId) {
      return res.status(400).json({
        message: 'Vendor does not have a Stripe account',
      });
    }

    // Check if user owns this vendor
    if (vendor.ownerId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to access this vendor' });
    }

    const refreshUrl = `${process.env.FRONTEND_URL}/vendor-dashboard?refresh=true`;
    const returnUrl = `${process.env.FRONTEND_URL}/vendor-dashboard?setup=complete`;

    const accountLink = await stripeService.createAccountLink(
      vendor.stripeAccountId,
      refreshUrl,
      returnUrl
    );

    res.json({ url: accountLink.url });
  } catch (error) {
    console.error('Error creating account link:', error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * @swagger
 * /stripe/account-status:
 *   get:
 *     tags: [Stripe]
 *     summary: Get vendor Stripe account status
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: vendorId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Account status retrieved
 */
router.get('/account-status', authGuard, async (req, res) => {
  try {
    const { vendorId } = req.query;

    if (!vendorId) {
      return res.status(400).json({ message: 'Vendor ID is required' });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    if (!vendor.stripeAccountId) {
      return res.json({
        setupRequired: true,
        message: 'Stripe account setup required',
      });
    }

    // Check if user owns this vendor
    if (vendor.ownerId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to access this vendor' });
    }

    const accountStatus = await stripeService.getAccountStatus(vendor.stripeAccountId);

    // Update vendor status based on Stripe account
    if (accountStatus.charges_enabled && !vendor.paymentEnabled) {
      vendor.paymentEnabled = true;
      vendor.stripeAccountStatus = 'active';
      await vendor.save();
    }

    res.json({
      ...accountStatus,
      setupRequired: !accountStatus.details_submitted,
      paymentEnabled: vendor.paymentEnabled,
    });
  } catch (error) {
    console.error('Error getting account status:', error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * @swagger
 * /stripe/login-link:
 *   post:
 *     tags: [Stripe]
 *     summary: Create login link for vendor to access Stripe dashboard
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [vendorId]
 *             properties:
 *               vendorId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Login link created
 */
router.post('/login-link', authGuard, async (req, res) => {
  try {
    const { vendorId } = req.body;

    if (!vendorId) {
      return res.status(400).json({ message: 'Vendor ID is required' });
    }

    const vendor = await Vendor.findById(vendorId);
    if (!vendor) {
      return res.status(404).json({ message: 'Vendor not found' });
    }

    if (!vendor.stripeAccountId) {
      return res.status(400).json({
        message: 'Vendor does not have a Stripe account',
      });
    }

    // Check if user owns this vendor
    if (vendor.ownerId !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized to access this vendor' });
    }

    const loginLink = await stripeService.createLoginLink(vendor.stripeAccountId);

    res.json({ url: loginLink.url });
  } catch (error) {
    console.error('Error creating login link:', error);
    res.status(500).json({ message: error.message });
  }
});

/**
 * Handle Stripe webhooks
 */
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const sig = req.headers['stripe-signature'];
    const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

    let event;

    if (endpointSecret) {
      try {
        event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
      } catch (err) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
      }
    } else {
      event = req.body;
    }

    await stripeService.handleWebhook(event);

    res.json({ received: true });
  } catch (error) {
    console.error('Error handling webhook:', error);
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
