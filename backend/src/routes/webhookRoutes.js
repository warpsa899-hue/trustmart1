// src/routes/webhookRoutes.js
const express = require('express');

const router = express.Router();
const webhookController = require('../controllers/webhookController');

/**
 * @swagger
 * tags:
 *   name: Webhooks
 *   description: Webhook endpoints for external services
 */

/**
 * @swagger
 * /webhooks:
 *   post:
 *     tags: [Webhooks]
 *     summary: Receive webhook event
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [event]
 *             properties:
 *               event:
 *                 type: string
 *                 enum: [payment.success, order.shipped, refund.processed]
 *               data:
 *                 type: object
 *     responses:
 *       200:
 *         description: Webhook processed
 *       422:
 *         description: Invalid webhook payload
 */
router.post('/', webhookController.receive);

module.exports = router;
