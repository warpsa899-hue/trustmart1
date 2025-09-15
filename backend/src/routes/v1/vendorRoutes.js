const express = require('express');

const router = express.Router();
const vendorController = require('../../controllers/vendorController');
const authGuard = require('../../middlewares/authGuard');

/**
 * @swagger
 * tags:
 *   name: Vendors
 *   description: Vendor management endpoints
 */

/**
 * @swagger
 * /vendors:
 *   get:
 *     tags: [Vendors]
 *     summary: List all vendors
 *     parameters:
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search vendors by name
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [active, inactive]
 *     responses:
 *       200:
 *         description: Success
 */
router.get('/', vendorController.list);

/**
 * @swagger
 * /vendors/{slug}:
 *   get:
 *     tags: [Vendors]
 *     summary: Get vendor by slug
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Success
 *       404:
 *         description: Vendor not found
 */
router.get('/:slug', vendorController.getBySlug);

/**
 * @swagger
 * /vendors/{slug}/products:
 *   get:
 *     tags: [Vendors]
 *     summary: Get vendor products
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Success
 *       404:
 *         description: Vendor not found
 */
router.get('/:slug/products', vendorController.getProducts);

module.exports = router;
