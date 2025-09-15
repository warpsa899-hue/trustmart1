const express = require('express');

const router = express.Router();
const productController = require('../../controllers/productController');
const authGuard = require('../../middlewares/authGuard');

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Product management
 */

router.get('/', productController.list);
router.post('/', authGuard, productController.create);
router.get('/:id', productController.get);
router.put('/:id', authGuard, productController.update);
router.delete('/:id', authGuard, productController.delete);

module.exports = router;
