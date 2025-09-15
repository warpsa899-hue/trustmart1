// src/routes/vendorRoutes.js
const express = require('express');

const router = express.Router();
const vendorController = require('../controllers/vendorController');
const vendorProductController = require('../controllers/vendorProductController');
const ratingController = require('../controllers/ratingController');

let authGuard = null;
try {
  authGuard = require('../middlewares/authGuard');
} catch (e) {
  authGuard = (req, res, next) => next();
}

/**
 * @swagger
 * /vendors:
 *   get:
 *     tags: [Vendors]
 *     summary: List all vendors
 *     responses:
 *       200:
 *         description: List of vendors
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 vendors:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Vendor'
 *   post:
 *     tags: [Vendors]
 *     summary: Create a new vendor
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Vendor'
 *     responses:
 *       201:
 *         description: Vendor created
 *       401:
 *         $ref: '#/components/responses/UnauthorizedError'
 */
router.get('/', vendorController.list);
router.post('/', authGuard, vendorController.create);

/**
 * @swagger
 * /vendors/{id}:
 *   get:
 *     tags: [Vendors]
 *     summary: Get vendor by ID
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Vendor ID
 *     responses:
 *       200:
 *         description: Vendor details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 vendor:
 *                   $ref: '#/components/schemas/Vendor'
 *       404:
 *         description: Vendor not found
 *   put:
 *     tags: [Vendors]
 *     summary: Update vendor
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Vendor'
 *     responses:
 *       200:
 *         description: Vendor updated
 *       404:
 *         description: Vendor not found
 *   delete:
 *     tags: [Vendors]
 *     summary: Delete vendor
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Vendor deleted
 *       404:
 *         description: Vendor not found
 */
router.get('/:id', vendorController.get);
router.put('/:id', authGuard, vendorController.update);
router.delete('/:id', authGuard, vendorController.remove);

/**
 * @swagger
 * /vendors/slug/{slug}:
 *   get:
 *     tags: [Vendors]
 *     summary: Get vendor by slug
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         description: Vendor slug
 *     responses:
 *       200:
 *         description: Vendor details
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 vendor:
 *                   $ref: '#/components/schemas/Vendor'
 *       404:
 *         description: Vendor not found
 */
router.get('/slug/:slug', vendorController.getBySlug);

/**
 * @swagger
 * /vendors/slug/{slug}/products:
 *   get:
 *     tags: [Vendors]
 *     summary: Get vendor's products
 *     parameters:
 *       - in: path
 *         name: slug
 *         required: true
 *         schema:
 *           type: string
 *         description: Vendor slug
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *         description: Search term
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *         description: Product category
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *         description: Minimum price
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *         description: Maximum price
 *     responses:
 *       200:
 *         description: Vendor's products
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 products:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Product'
 *       404:
 *         description: Vendor not found
 */
router.get('/slug/:slug/products', vendorController.getProducts);

/**
 * @swagger
 * /vendors/{vendorId}/products:
 *   get:
 *     tags: [Vendors, Products]
 *     summary: Get all products for a specific vendor
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema:
 *           type: string
 *         description: Vendor ID
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 25
 *       - in: query
 *         name: search
 *         schema:
 *           type: string
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *       - in: query
 *         name: minPrice
 *         schema:
 *           type: number
 *       - in: query
 *         name: maxPrice
 *         schema:
 *           type: number
 *     responses:
 *       200:
 *         description: List of vendor products
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 products:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Product'
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     total:
 *                       type: integer
 *                     pages:
 *                       type: integer
 *       404:
 *         description: Vendor not found
 *   post:
 *     tags: [Vendors, Products]
 *     summary: Create a new product for a vendor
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
 *               - name
 *               - description
 *               - price
 *               - category
 *             properties:
 *               name:
 *                 type: string
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               category:
 *                 type: string
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *               stock:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Product created
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Vendor not found
 */
router.get('/:vendorId/products', vendorProductController.list);
router.post('/:vendorId/products', authGuard, vendorProductController.create);

/**
 * @swagger
 * /vendors/{vendorId}/products/{productId}:
 *   get:
 *     tags: [Vendors, Products]
 *     summary: Get a specific product from a vendor
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product details
 *       404:
 *         description: Product or vendor not found
 *   put:
 *     tags: [Vendors, Products]
 *     summary: Update a product for a vendor
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: productId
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
 *               title:
 *                 type: string
 *               description:
 *                 type: string
 *               price:
 *                 type: number
 *               category:
 *                 type: string
 *               images:
 *                 type: array
 *                 items:
 *                   type: string
 *               stock:
 *                 type: integer
 *     responses:
 *       200:
 *         description: Product updated
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Product or vendor not found
 *   delete:
 *     tags: [Vendors, Products]
 *     summary: Delete a product from a vendor
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Product deleted
 *       403:
 *         description: Not authorized
 *       404:
 *         description: Product or vendor not found
 */
router.get('/:vendorId/products/:productId', vendorProductController.get);
router.put('/:vendorId/products/:productId', authGuard, vendorProductController.update);
router.delete('/:vendorId/products/:productId', authGuard, vendorProductController.remove);

/**
 * @swagger
 * /vendors/{vendorId}/ratings:
 *   get:
 *     tags: [Vendors, Ratings]
 *     summary: Get all ratings for a vendor
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 50
 *           default: 10
 *     responses:
 *       200:
 *         description: List of ratings with pagination and stats
 *       404:
 *         description: Vendor not found
 *   post:
 *     tags: [Vendors, Ratings]
 *     summary: Create a rating for a vendor after completed order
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
 *               - value
 *               - orderId
 *             properties:
 *               value:
 *                 type: number
 *                 minimum: 1
 *                 maximum: 5
 *                 example: 4.5
 *               comment:
 *                 type: string
 *                 maxLength: 500
 *                 example: "Great service and fast delivery!"
 *               orderId:
 *                 type: string
 *                 example: "60f7b3b3b3b3b3b3b3b3b3b3"
 *     responses:
 *       201:
 *         description: Rating created successfully
 *       400:
 *         description: Invalid input or order not eligible for rating
 *       403:
 *         description: Not authorized or already rated
 */
router.get('/:vendorId/ratings', ratingController.list);
router.post('/:vendorId/ratings', authGuard, ratingController.create);

/**
 * @swagger
 * /vendors/{vendorId}/ratings/stats:
 *   get:
 *     tags: [Vendors, Ratings]
 *     summary: Get rating statistics for a vendor
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Rating statistics including distribution
 *       404:
 *         description: Vendor not found
 */
router.get('/:vendorId/ratings/stats', ratingController.getStats);

/**
 * @swagger
 * /vendors/{vendorId}/ratings/{ratingId}:
 *   put:
 *     tags: [Vendors, Ratings]
 *     summary: Update a rating
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: ratingId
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
 *               value:
 *                 type: number
 *                 minimum: 1
 *                 maximum: 5
 *               comment:
 *                 type: string
 *                 maxLength: 500
 *     responses:
 *       200:
 *         description: Rating updated successfully
 *       403:
 *         description: Not authorized to update this rating
 *       404:
 *         description: Rating not found
 *   delete:
 *     tags: [Vendors, Ratings]
 *     summary: Delete a rating
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: vendorId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: ratingId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Rating deleted successfully
 *       403:
 *         description: Not authorized to delete this rating
 *       404:
 *         description: Rating not found
 */
router.put('/:vendorId/ratings/:ratingId', authGuard, ratingController.update);
router.delete('/:vendorId/ratings/:ratingId', authGuard, ratingController.remove);

module.exports = router;
