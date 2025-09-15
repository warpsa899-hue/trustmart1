const express = require('express');

const router = express.Router();
const vendorWalletController = require('../controllers/vendorWalletController');
const authGuard = require('../middlewares/authGuard');
const { roleGuard } = require('../middlewares/roleGuard');

// Apply authentication to all routes
router.use(authGuard);

/**
 * @swagger
 * tags:
 *   name: VendorWallet
 *   description: Vendor wallet and financial management
 */

/**
 * @swagger
 * /vendor-wallet/my-wallet:
 *   get:
 *     tags: [VendorWallet]
 *     summary: Get current vendor's wallet details
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Vendor wallet details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 wallet:
 *                   type: object
 *                   properties:
 *                     vendorId:
 *                       type: string
 *                     availableBalance:
 *                       type: object
 *                     pendingBalance:
 *                       type: object
 *                     totalEarnings:
 *                       type: object
 *                     totalWithdrawn:
 *                       type: object
 *                     payoutSettings:
 *                       type: object
 *                     stats:
 *                       type: object
 *                     recentTransactions:
 *                       type: array
 */
router.get('/my-wallet', roleGuard(['vendor']), vendorWalletController.getMyWallet);

/**
 * @swagger
 * /vendor-wallet/{vendorId}:
 *   get:
 *     tags: [VendorWallet]
 *     summary: Get specific vendor wallet (admin or owner only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema:
 *           type: string
 *         description: Vendor ID
 *     responses:
 *       200:
 *         description: Vendor wallet details
 *       403:
 *         description: Access denied
 *       404:
 *         description: Vendor not found
 */
router.get('/:vendorId', vendorWalletController.getWallet);

/**
 * @swagger
 * /vendor-wallet/payout/request:
 *   post:
 *     tags: [VendorWallet]
 *     summary: Request payout to bank account
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *             properties:
 *               amount:
 *                 type: number
 *                 minimum: 50
 *               currency:
 *                 type: string
 *                 enum: [ZAR, USD, EUR]
 *                 default: ZAR
 *     responses:
 *       200:
 *         description: Payout requested successfully
 *       400:
 *         description: Invalid payout request
 */
router.post('/payout/request', roleGuard(['vendor']), vendorWalletController.requestPayout);

/**
 * @swagger
 * /vendor-wallet/payout/settings:
 *   put:
 *     tags: [VendorWallet]
 *     summary: Update payout settings
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               minimumPayout:
 *                 type: number
 *                 minimum: 50
 *               autoPayoutEnabled:
 *                 type: boolean
 *               payoutSchedule:
 *                 type: string
 *                 enum: [daily, weekly, monthly, manual]
 *     responses:
 *       200:
 *         description: Payout settings updated
 */
router.put('/payout/settings', roleGuard(['vendor']), vendorWalletController.updatePayoutSettings);

/**
 * @swagger
 * /vendor-wallet/stripe/account-status:
 *   get:
 *     tags: [VendorWallet]
 *     summary: Get Stripe account status and onboarding link
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Stripe account status
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 stripeAccount:
 *                   type: object
 *                 onboardingLink:
 *                   type: string
 *                 needsOnboarding:
 *                   type: boolean
 */
router.get(
  '/stripe/account-status',
  roleGuard(['vendor']),
  vendorWalletController.getStripeAccountStatus
);

/**
 * @swagger
 * /vendor-wallet/transactions:
 *   get:
 *     tags: [VendorWallet]
 *     summary: Get transaction history with pagination
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 20
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [sale, commission, payout, refund, chargeback, adjustment]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [pending, completed, failed, cancelled]
 *     responses:
 *       200:
 *         description: Transaction history
 */
router.get('/transactions', roleGuard(['vendor']), vendorWalletController.getTransactionHistory);

/**
 * @swagger
 * /vendor-wallet/{vendorId}/add-test-balance:
 *   post:
 *     tags: [VendorWallet]
 *     summary: Add test balance (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *             properties:
 *               amount:
 *                 type: number
 *               currency:
 *                 type: string
 *                 default: ZAR
 *               type:
 *                 type: string
 *                 default: adjustment
 *     responses:
 *       200:
 *         description: Balance added successfully
 *       403:
 *         description: Admin access required
 */
router.post(
  '/:vendorId/add-test-balance',
  roleGuard(['admin']),
  vendorWalletController.addTestBalance
);

module.exports = router;
