const express = require('express');

const router = express.Router();
const orderController = require('../../controllers/orderController');
const authGuard = require('../../middlewares/authGuard');

/**
 * @swagger
 * tags:
 *   name: Orders
 *   description: Order management
 */

router.get('/', authGuard, orderController.list);
router.post('/', authGuard, orderController.create);
router.get('/:id', authGuard, orderController.get);
router.patch('/:id/status', authGuard, orderController.updateStatus);
router.post('/:id/confirm-delivery', authGuard, orderController.confirmDelivery);

module.exports = router;
