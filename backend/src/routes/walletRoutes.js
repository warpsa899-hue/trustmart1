// src/routes/walletRoutes.js
const express = require('express');

const router = express.Router();
const walletController = require('../controllers/walletController');
const authGuard = require('../middlewares/authGuard');

/**
 * @swagger
 * tags:
 *   name: Wallets
 *   description: Digital wallet operations
 */

/**
 * @swagger
 * /wallets/me:
 *   get:
 *     tags: [Wallets]
 *     summary: Get authenticated user's wallet
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Wallet details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 balance:
 *                   type: number
 *                 currency:
 *                   type: string
 *                   example: "USD"
 *                 transactions:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       id:
 *                         type: string
 *                       amount:
 *                         type: number
 *                       type:
 *                         type: string
 *                         enum: [credit, debit]
 *                       status:
 *                         type: string
 *                       createdAt:
 *                         type: string
 *                         format: date-time
 */
router.get('/me', authGuard, walletController.getMyWallet);

/**
 * @swagger
 * /wallets/topup:
 *   post:
 *     tags: [Wallets]
 *     summary: Add funds to wallet
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [amount]
 *             properties:
 *               amount:
 *                 type: number
 *                 minimum: 1
 *               paymentMethod:
 *                 type: string
 *                 enum: [card, bank, crypto]
 *     responses:
 *       201:
 *         description: Top-up successful
 */
router.post('/fund', authGuard, walletController.fundWallet);
router.post('/withdraw', authGuard, walletController.withdrawWallet);

module.exports = router;
