const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const vendorApplicationController = require('../controllers/vendorApplicationController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/optionalAuth');

// @route   POST /api/vendor-applications
// @desc    Submit vendor application
// @access  Private
router.post(
  '/',
  [
    protect,
    [
      body('businessName', 'Business name is required').not().isEmpty(),
      body('businessDescription', 'Business description is required').not().isEmpty(),
      body('contactPhone', 'Contact phone is required').not().isEmpty(),
      body('businessType', 'Business type is required').not().isEmpty(),
      body('taxNumber', 'Tax number is required').not().isEmpty(),
    ]
  ],
  vendorApplicationController.submitApplication
);

// @route   GET /api/vendor-applications/my-applications
// @desc    Get user's applications
// @access  Private
router.get('/my-applications', protect, vendorApplicationController.getMyApplications);

// @route   GET /api/vendor-applications
// @desc    Get all applications (admin only)
// @access  Private (Admin)
router.get(
  '/',
  [protect, (req, res, next) => {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    next();
  }],
  vendorApplicationController.getAllApplications
);

// @route   GET /api/vendor-applications/:id
// @desc    Get application by ID
// @access  Private (Admin or Owner)
router.get('/:id', protect, vendorApplicationController.getApplicationById);

// @route   PUT /api/vendor-applications/:id/assign
// @desc    Assign reviewer to application
// @access  Private (Admin)
router.put(
  '/:id/assign',
  [
    protect,
    (req, res, next) => {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Not authorized' });
      }
      next();
    },
    body('reviewerId', 'Reviewer ID is required').not().isEmpty()
  ],
  vendorApplicationController.assignReviewer
);

// @route   PUT /api/vendor-applications/:id/approve
// @desc    Approve application
// @access  Private (Admin)
router.put(
  '/:id/approve',
  [
    protect,
    (req, res, next) => {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Not authorized' });
      }
      next();
    }
  ],
  vendorApplicationController.approveApplication
);

// @route   PUT /api/vendor-applications/:id/reject
// @desc    Reject application
// @access  Private (Admin)
router.put(
  '/:id/reject',
  [
    protect,
    (req, res, next) => {
      if (req.user.role !== 'admin') {
        return res.status(403).json({ message: 'Not authorized' });
      }
      next();
    },
    body('rejectionReason', 'Rejection reason is required').not().isEmpty()
  ],
  vendorApplicationController.rejectApplication
);

module.exports = router;