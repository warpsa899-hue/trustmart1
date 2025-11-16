const express = require('express');
const router = express.Router();
const reviewController = require('../controllers/reviewController');
const { auth } = require('../middleware/auth');
const { checkRole } = require('../middleware/checkRole');
const { check } = require('express-validator');

/**
 * @swagger
 * /api/v1/reviews:
 *   post:
 *     tags: [Reviews]
 *     summary: Create a new product review
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - productId
 *               - orderId
 *               - rating
 *               - title
 *               - comment
 *             properties:
 *               productId:
 *                 type: string
 *               orderId:
 *                 type: string
 *               rating:
 *                 type: number
 *                 minimum: 1
 *                 maximum: 5
 *               title:
 *                 type: string
 *               comment:
 *                 type: string
 *               images:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     url:
 *                       type: string
 *                     publicId:
 *                       type: string
 *     responses:
 *       201:
 *         description: Review created successfully
 *       400:
 *         description: Invalid input or user already reviewed this product
 *       404:
 *         description: Product not found
 */
router.post(
  '/',
  auth,
  [
    check('productId', 'Product ID is required').notEmpty(),
    check('orderId', 'Order ID is required').notEmpty(),
    check('rating', 'Rating must be between 1 and 5').isInt({ min: 1, max: 5 }),
    check('title', 'Title is required').notEmpty().isLength({ max: 100 }),
    check('comment', 'Comment is required').notEmpty().isLength({ max: 1000 })
  ],
  reviewController.createReview
);

/**
 * @swagger
 * /api/v1/reviews/products/{productId}:
 *   get:
 *     tags: [Reviews]
 *     summary: Get reviews for a product
 *     parameters:
 *       - in: path
 *         name: productId
 *         required: true
 *         schema:
 *           type: string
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
 *       - in: query
 *         name: sort
 *         schema:
 *           type: string
 *           enum: [newest, highest, lowest, helpful]
 *           default: newest
 *     responses:
 *       200:
 *         description: List of reviews
 *       404:
 *         description: Product not found
 */
router.get('/products/:productId', reviewController.getProductReviews);

/**
 * @swagger
 * /api/v1/reviews/user:
 *   get:
 *     tags: [Reviews]
 *     summary: Get reviews by the authenticated user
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
 *         description: List of user's reviews
 */
router.get('/user', auth, reviewController.getUserReviews);

/**
 * @swagger
 * /api/v1/reviews/{reviewId}:
 *   put:
 *     tags: [Reviews]
 *     summary: Update a review
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reviewId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               rating:
 *                 type: number
 *                 minimum: 1
 *                 maximum: 5
 *               title:
 *                 type: string
 *               comment:
 *                 type: string
 *               images:
 *                 type: array
 *                 items:
 *                   type: object
 *                   properties:
 *                     url:
 *                       type: string
 *                     publicId:
 *                       type: string
 *     responses:
 *       200:
 *         description: Review updated successfully
 *       404:
 *         description: Review not found or not owned by user
 */
router.put('/:reviewId', auth, reviewController.updateReview);

/**
 * @swagger
 * /api/v1/reviews/{reviewId}:
 *   delete:
 *     tags: [Reviews]
 *     summary: Delete a review
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reviewId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Review deleted successfully
 *       404:
 *         description: Review not found or not owned by user
 */
router.delete('/:reviewId', auth, reviewController.deleteReview);

/**
 * @swagger
 * /api/v1/reviews/{reviewId}/helpful:
 *   post:
 *     tags: [Reviews]
 *     summary: Mark a review as helpful or remove the mark
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reviewId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Review marked as helpful or mark removed
 *       404:
 *         description: Review not found
 */
router.post('/:reviewId/helpful', auth, reviewController.markReviewHelpful);

/**
 * @swagger
 * /api/v1/reviews/{reviewId}/vendor-response:
 *   post:
 *     tags: [Reviews]
 *     summary: Add vendor response to a review
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reviewId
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
 *               - comment
 *             properties:
 *               comment:
 *                 type: string
 *     responses:
 *       200:
 *         description: Response added successfully
 *       403:
 *         description: Not authorized to respond to this review
 *       404:
 *         description: Review not found
 */
router.post(
  '/:reviewId/vendor-response',
  auth,
  checkRole(['vendor']),
  reviewController.vendorResponse
);

/**
 * @swagger
 * /api/v1/reviews/{reviewId}/moderate:
 *   post:
 *     tags: [Reviews]
 *     summary: Moderate a review (admin only)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reviewId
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
 *               - status
 *             properties:
 *               status:
 *                 type: string
 *                 enum: [published, rejected]
 *               reason:
 *                 type: string
 *     responses:
 *       200:
 *         description: Review moderated successfully
 *       400:
 *         description: Invalid status
 *       404:
 *         description: Review not found
 */
router.post(
  '/:reviewId/moderate',
  auth,
  checkRole(['admin']),
  reviewController.moderateReview
);

module.exports = router;