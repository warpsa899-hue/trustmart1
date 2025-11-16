const express = require('express');
const router = express.Router();
const conversationController = require('../controllers/conversationController');
const { auth } = require('../middleware/auth');
const { check } = require('express-validator');

/**
 * @swagger
 * /api/v1/conversations:
 *   post:
 *     tags: [Conversations]
 *     summary: Create a new conversation
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - recipientId
 *               - initialMessage
 *             properties:
 *               recipientId:
 *                 type: string
 *               subject:
 *                 type: string
 *               initialMessage:
 *                 type: string
 *               type:
 *                 type: string
 *                 enum: [direct, order, support, vendor-application]
 *                 default: direct
 *               relatedOrder:
 *                 type: string
 *               relatedVendorApplication:
 *                 type: string
 *     responses:
 *       201:
 *         description: Conversation created successfully
 *       400:
 *         description: Invalid input or conversation already exists
 *       404:
 *         description: Recipient not found
 */
router.post(
  '/',
  auth,
  [
    check('recipientId', 'Recipient ID is required').notEmpty(),
    check('initialMessage', 'Initial message is required').notEmpty()
  ],
  conversationController.createConversation
);

/**
 * @swagger
 * /api/v1/conversations:
 *   get:
 *     tags: [Conversations]
 *     summary: Get user's conversations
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
 *           enum: [direct, order, support, vendor-application]
 *     responses:
 *       200:
 *         description: List of conversations
 */
router.get('/', auth, conversationController.getUserConversations);

/**
 * @swagger
 * /api/v1/conversations/{conversationId}:
 *   get:
 *     tags: [Conversations]
 *     summary: Get a single conversation with messages
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Conversation details with messages
 *       404:
 *         description: Conversation not found or no access
 */
router.get('/:conversationId', auth, conversationController.getConversation);

/**
 * @swagger
 * /api/v1/conversations/{conversationId}/messages:
 *   post:
 *     tags: [Conversations]
 *     summary: Send a message in a conversation
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: conversationId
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
 *               - content
 *             properties:
 *               content:
 *                 type: string
 *               attachments:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     url:
 *                       type: string
 *                     publicId:
 *                       type: string
 *                     type:
 *                       type: string
 *     responses:
 *       201:
 *         description: Message sent successfully
 *       404:
 *         description: Conversation not found or no access
 */
router.post(
  '/:conversationId/messages',
  auth,
  [
    check('content', 'Message content is required').notEmpty()
  ],
  conversationController.sendMessage
);

/**
 * @swagger
 * /api/v1/conversations/{conversationId}/read:
 *   post:
 *     tags: [Conversations]
 *     summary: Mark conversation as read
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Conversation marked as read
 *       404:
 *         description: Conversation not found or no access
 */
router.post('/:conversationId/read', auth, conversationController.markAsRead);

/**
 * @swagger
 * /api/v1/conversations/{conversationId}/archive:
 *   post:
 *     tags: [Conversations]
 *     summary: Archive a conversation
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: conversationId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Conversation archived successfully
 *       404:
 *         description: Conversation not found or no access
 */
router.post('/:conversationId/archive', auth, conversationController.archiveConversation);

module.exports = router;