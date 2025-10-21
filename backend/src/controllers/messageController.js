const Message = require('../models/Message');
const User = require('../models/User');

// Create new message/ticket
exports.createMessage = async (req, res) => {
  try {
    const { subject, content, category, priority } = req.body;
    
    const message = await Message.create({
      sender: req.user._id,
      senderRole: req.user.role,
      subject,
      content,
      category: category || 'general',
      priority: priority || 'medium'
    });

    await message.populate('sender', 'name email role');

    res.status(201).json({
      success: true,
      message: message
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to create message',
      error: error.message
    });
  }
};

// Get messages for current user
exports.getMyMessages = async (req, res) => {
  try {
    const { status, category } = req.query;
    const filter = { sender: req.user._id };
    
    if (status) filter.status = status;
    if (category) filter.category = category;

    const messages = await Message.find(filter)
      .populate('sender', 'name email role')
      .populate('replies.sender', 'name email role')
      .sort({ lastReplyAt: -1 });

    res.json({
      success: true,
      count: messages.length,
      messages
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages',
      error: error.message
    });
  }
};

// Get all messages (admin only)
exports.getAllMessages = async (req, res) => {
  try {
    const { status, category, senderRole, priority } = req.query;
    const filter = {};
    
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (senderRole) filter.senderRole = senderRole;
    if (priority) filter.priority = priority;

    const messages = await Message.find(filter)
      .populate('sender', 'name email role')
      .populate('replies.sender', 'name email role')
      .populate('assignedTo', 'name email')
      .sort({ lastReplyAt: -1, createdAt: -1 });

    // Get statistics
    const stats = {
      total: await Message.countDocuments(),
      open: await Message.countDocuments({ status: 'open' }),
      inProgress: await Message.countDocuments({ status: 'in-progress' }),
      resolved: await Message.countDocuments({ status: 'resolved' }),
      closed: await Message.countDocuments({ status: 'closed' }),
      unread: await Message.countDocuments({ isRead: false })
    };

    res.json({
      success: true,
      count: messages.length,
      stats,
      messages
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages',
      error: error.message
    });
  }
};

// Get single message
exports.getMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.id)
      .populate('sender', 'name email role')
      .populate('replies.sender', 'name email role')
      .populate('assignedTo', 'name email');

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check permissions
    if (req.user.role !== 'admin' && message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to view this message'
      });
    }

    // Mark as read if user is viewing their own message
    if (!message.isRead && message.sender.toString() === req.user._id.toString()) {
      message.isRead = true;
      await message.save();
    }

    res.json({
      success: true,
      message
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch message',
      error: error.message
    });
  }
};

// Reply to message
exports.replyToMessage = async (req, res) => {
  try {
    const { content } = req.body;
    
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    // Check permissions
    if (req.user.role !== 'admin' && message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to reply to this message'
      });
    }

    message.replies.push({
      sender: req.user._id,
      senderRole: req.user.role,
      content
    });

    message.lastReplyAt = Date.now();
    
    // If admin replies, mark as in-progress
    if (req.user.role === 'admin' && message.status === 'open') {
      message.status = 'in-progress';
    }

    // Mark as unread for the other party
    message.isRead = false;

    await message.save();
    await message.populate('sender', 'name email role');
    await message.populate('replies.sender', 'name email role');

    res.json({
      success: true,
      message
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to reply to message',
      error: error.message
    });
  }
};

// Update message status (admin only)
exports.updateMessageStatus = async (req, res) => {
  try {
    const { status, priority, assignedTo } = req.body;
    
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    if (status) message.status = status;
    if (priority) message.priority = priority;
    if (assignedTo) message.assignedTo = assignedTo;

    await message.save();
    await message.populate('sender', 'name email role');
    await message.populate('assignedTo', 'name email');

    res.json({
      success: true,
      message
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to update message',
      error: error.message
    });
  }
};

// Delete message (admin only)
exports.deleteMessage = async (req, res) => {
  try {
    const message = await Message.findById(req.params.id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found'
      });
    }

    await message.deleteOne();

    res.json({
      success: true,
      message: 'Message deleted successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to delete message',
      error: error.message
    });
  }
};
