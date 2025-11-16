const express = require('express');

const router = express.Router();
const adminController = require('../controllers/adminController');
const authGuard = require('../middlewares/authGuard');
const { roleGuard } = require('../middlewares/roleGuard');

// Apply admin authentication to all routes
router.use(authGuard);
router.use(roleGuard(['admin']));

/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: Admin dashboard and management endpoints
 */

/**
 * @swagger
 * /admin/dashboard:
 *   get:
 *     tags: [Admin]
 *     summary: Get dashboard analytics and statistics
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Dashboard analytics data
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 summary:
 *                   type: object
 *                 charts:
 *                   type: object
 *                 recentActivity:
 *                   type: object
 */
router.get('/dashboard', adminController.getDashboardAnalytics);

/**
 * @swagger
 * /admin/users:
 *   get:
 *     tags: [Admin]
 *     summary: Get all users with filtering and pagination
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
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: role
 *         schema:
 *           type: string
 *           enum: [user, vendor, admin]
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive]
 *     responses:
 *       200:
 *         description: List of users with pagination info
 */
router.get('/users', adminController.getUsers);

/**
 * @swagger
 * /admin/users/{userId}:
 *   get:
 *     tags: [Admin]
 *     summary: Get user details
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: User details with orders and vendor info
 */
router.get('/users/:userId', adminController.getUserDetails);

/**
 * @swagger
 * /admin/users/{userId}:
 *   put:
 *     tags: [Admin]
 *     summary: Update user information
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum: [user, vendor, admin]
 *               isActive:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: User updated successfully
 */
router.put('/users/:userId', adminController.updateUser);

/**
 * @swagger
 * /admin/users/{userId}/toggle-status:
 *   patch:
 *     tags: [Admin]
 *     summary: Suspend or activate user account
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               isActive:
 *                 type: boolean
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: User status updated
 */
router.patch('/users/:userId/toggle-status', adminController.toggleUserStatus);

/**
 * @swagger
 * /admin/users/{userId}:
 *   delete:
 *     tags: [Admin]
 *     summary: Delete user account (soft delete)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: User deleted successfully
 */
router.delete('/users/:userId', adminController.deleteUser);

/**
 * @swagger
 * /admin/platform-wallet:
 *   get:
 *     tags: [Admin]
 *     summary: Get platform wallet details and transactions
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Platform wallet information
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 balance:
 *                   type: object
 *                 escrowHeld:
 *                   type: object
 *                 totalCommissions:
 *                   type: object
 *                 recentTransactions:
 *                   type: array
 */
router.get('/platform-wallet', adminController.getPlatformWallet);

/**
 * @swagger
 * /admin/platform-config:
 *   put:
 *     tags: [Admin]
 *     summary: Update platform configuration
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               commissionRate:
 *                 type: number
 *                 minimum: 0
 *                 maximum: 1
 *               escrowHoldPeriod:
 *                 type: number
 *                 minimum: 1
 *     responses:
 *       200:
 *         description: Platform configuration updated
 */
router.put('/platform-config', adminController.updatePlatformConfig);

/**
 * @swagger
 * /admin/orders:
 *   get:
 *     tags: [Admin]
 *     summary: Get all orders with admin controls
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
 *         name: status
 *         schema:
 *           type: string
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: List of orders with admin controls
 */
router.get('/orders', adminController.getOrders);

/**
 * @swagger
 * /admin/orders/{orderId}/release-escrow:
 *   post:
 *     tags: [Admin]
 *     summary: Manually release escrow funds for an order
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Escrow released successfully
 */
router.post('/orders/:orderId/release-escrow', adminController.releaseEscrow);

/**
 * @swagger
 * /admin/orders/{orderId}/process-dispute:
 *   post:
 *     tags: [Admin]
 *     summary: Process dispute for an order
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               approved:
 *                 type: boolean
 *                 description: Whether to approve the refund request
 *               resolution:
 *                 type: string
 *                 description: Admin's resolution notes
 *               amount:
 *                 type: number
 *                 description: Refund amount (if different from order total)
 *     responses:
 *       200:
 *         description: Dispute processed successfully
 *       400:
 *         description: Invalid request or order not in dispute
 *       404:
 *         description: Order not found
 *       500:
 *         description: Server error
 */
router.post('/orders/:orderId/process-dispute', auth, checkRole(['admin']), adminController.processRefund);

/**
 * @swagger
 * /admin/orders/{orderId}/refund:
 *   post:
 *     tags: [Admin]
 *     summary: Process refund for an order
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: orderId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               amount:
 *                 type: number
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Refund processed successfully
 */
router.post('/orders/:orderId/refund', adminController.processRefund);

module.exports = router;
