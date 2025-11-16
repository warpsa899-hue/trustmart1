const express = require('express');
const router = express.Router();
const userSettingsController = require('../controllers/userSettingsController');
const { auth } = require('../middleware/auth');
const { check } = require('express-validator');
const { validateInput } = require('../middleware/security');

/**
 * @swagger
 * /api/v1/settings/profile:
 *   put:
 *     tags: [User Settings]
 *     summary: Update user profile
 *     security:
 *       - bearerAuth: []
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
 *               phone:
 *                 type: string
 *               address:
 *                 type: object
 *     responses:
 *       200:
 *         description: Profile updated successfully
 *       400:
 *         description: Invalid input
 */
router.put(
  '/profile',
  auth,
  [
    check('email', 'Please include a valid email').optional().isEmail(),
    check('name', 'Name is required').optional().notEmpty()
  ],
  validateInput,
  userSettingsController.updateProfile
);

/**
 * @swagger
 * /api/v1/settings/password:
 *   put:
 *     tags: [User Settings]
 *     summary: Change user password
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - currentPassword
 *               - newPassword
 *               - confirmPassword
 *             properties:
 *               currentPassword:
 *                 type: string
 *               newPassword:
 *                 type: string
 *               confirmPassword:
 *                 type: string
 *     responses:
 *       200:
 *         description: Password changed successfully
 *       401:
 *         description: Current password is incorrect
 */
router.put(
  '/password',
  auth,
  [
    check('currentPassword', 'Current password is required').notEmpty(),
    check('newPassword', 'Password must be at least 6 characters').isLength({ min: 6 }),
    check('confirmPassword', 'Confirm password is required').notEmpty()
  ],
  validateInput,
  userSettingsController.changePassword
);

/**
 * @swagger
 * /api/v1/settings/notifications:
 *   put:
 *     tags: [User Settings]
 *     summary: Update notification preferences
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               emailNotifications:
 *                 type: boolean
 *               pushNotifications:
 *                 type: boolean
 *               smsNotifications:
 *                 type: boolean
 *               marketingEmails:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Notification preferences updated
 */
router.put('/notifications', auth, userSettingsController.updateNotificationPreferences);

/**
 * @swagger
 * /api/v1/settings/security/2fa/enable:
 *   post:
 *     tags: [User Settings]
 *     summary: Enable two-factor authentication
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Two-factor authentication enabled
 */
router.post('/security/2fa/enable', auth, userSettingsController.enableTwoFactorAuth);

/**
 * @swagger
 * /api/v1/settings/security/2fa/disable:
 *   post:
 *     tags: [User Settings]
 *     summary: Disable two-factor authentication
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - password
 *             properties:
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Two-factor authentication disabled
 *       401:
 *         description: Password is incorrect
 */
router.post(
  '/security/2fa/disable',
  auth,
  [
    check('password', 'Password is required').notEmpty()
  ],
  validateInput,
  userSettingsController.disableTwoFactorAuth
);

/**
 * @swagger
 * /api/v1/settings/activity:
 *   get:
 *     tags: [User Settings]
 *     summary: Get account activity log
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
 *           default: 10
 *     responses:
 *       200:
 *         description: Account activity log
 */
router.get('/activity', auth, userSettingsController.getAccountActivity);

/**
 * @swagger
 * /api/v1/settings/account:
 *   delete:
 *     tags: [User Settings]
 *     summary: Delete user account
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - password
 *             properties:
 *               password:
 *                 type: string
 *     responses:
 *       200:
 *         description: Account deleted successfully
 *       401:
 *         description: Password is incorrect
 */
router.delete(
  '/account',
  auth,
  [
    check('password', 'Password is required').notEmpty()
  ],
  validateInput,
  userSettingsController.deleteAccount
);

module.exports = router;