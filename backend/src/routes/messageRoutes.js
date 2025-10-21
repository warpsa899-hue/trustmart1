const express = require('express');
const router = express.Router();
const {
  createMessage,
  getMyMessages,
  getAllMessages,
  getMessage,
  replyToMessage,
  updateMessageStatus,
  deleteMessage
} = require('../controllers/messageController');
const { protect, authorize } = require('../middleware/optionalAuth');

// All routes require authentication
router.use(protect);

// User/Vendor routes
router.post('/', createMessage);
router.get('/my-messages', getMyMessages);
router.get('/:id', getMessage);
router.post('/:id/reply', replyToMessage);

// Admin-only routes
router.get('/', authorize('admin'), getAllMessages);
router.patch('/:id/status', authorize('admin'), updateMessageStatus);
router.delete('/:id', authorize('admin'), deleteMessage);

module.exports = router;
