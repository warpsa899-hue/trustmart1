const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/User');
const mongoose = require('mongoose');
const { validationResult } = require('express-validator');

// Create a new conversation
exports.createConversation = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { recipientId, subject, initialMessage, type = 'direct', relatedOrder, relatedVendorApplication } = req.body;
    const senderId = req.user.id;
    const senderRole = req.user.role;

    // Validate recipient exists
    const recipient = await User.findById(recipientId);
    if (!recipient) {
      return res.status(404).json({ message: 'Recipient not found' });
    }

    // Check if direct conversation already exists between these users
    if (type === 'direct') {
      const existingConversation = await Conversation.findOne({
        type: 'direct',
        'participants.user': { $all: [senderId, recipientId] }
      });

      if (existingConversation) {
        return res.status(400).json({
          message: 'Conversation already exists',
          conversationId: existingConversation._id
        });
      }
    }

    // Create new conversation
    const conversation = new Conversation({
      participants: [
        {
          user: senderId,
          role: senderRole,
          unreadCount: 0,
          lastSeen: new Date()
        },
        {
          user: recipientId,
          role: recipient.role,
          unreadCount: 1,
          lastSeen: null
        }
      ],
      type,
      subject,
      lastMessage: {
        content: initialMessage,
        sender: senderId,
        timestamp: new Date()
      },
      relatedOrder: relatedOrder || null,
      relatedVendorApplication: relatedVendorApplication || null
    });

    await conversation.save();

    // Create first message
    const message = new Message({
      conversation: conversation._id,
      sender: senderId,
      content: initialMessage,
      readBy: [{ user: senderId }]
    });

    await message.save();

    // Populate sender and recipient info
    const populatedConversation = await Conversation.findById(conversation._id)
      .populate('participants.user', 'name email avatar role')
      .populate('lastMessage.sender', 'name avatar');

    res.status(201).json({
      message: 'Conversation created successfully',
      conversation: populatedConversation
    });
  } catch (error) {
    console.error('Error creating conversation:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get user's conversations
exports.getUserConversations = async (req, res) => {
  try {
    const userId = req.user.id;
    const { page = 1, limit = 20, type } = req.query;

    const query = { 'participants.user': userId };
    
    // Filter by type if provided
    if (type) {
      query.type = type;
    }

    const total = await Conversation.countDocuments(query);

    const conversations = await Conversation.find(query)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate('participants.user', 'name email avatar role')
      .populate('lastMessage.sender', 'name avatar')
      .populate('relatedOrder', 'code total status')
      .populate('relatedVendorApplication', 'businessName status');

    res.json({
      conversations,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Error fetching conversations:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get a single conversation
exports.getConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    // Validate conversation ID
    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({ message: 'Invalid conversation ID' });
    }

    // Find conversation and check if user is a participant
    const conversation = await Conversation.findOne({
      _id: conversationId,
      'participants.user': userId
    })
      .populate('participants.user', 'name email avatar role')
      .populate('relatedOrder', 'code total status')
      .populate('relatedVendorApplication', 'businessName status');

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found or you do not have access' });
    }

    // Update user's last seen and reset unread count
    await Conversation.updateOne(
      { _id: conversationId, 'participants.user': userId },
      {
        $set: {
          'participants.$.lastSeen': new Date(),
          'participants.$.unreadCount': 0
        }
      }
    );

    // Get messages for this conversation
    const messages = await Message.find({ conversation: conversationId })
      .sort({ createdAt: 1 })
      .populate('sender', 'name avatar role')
      .populate('readBy.user', 'name');

    res.json({
      conversation,
      messages
    });
  } catch (error) {
    console.error('Error fetching conversation:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Send a message in a conversation
exports.sendMessage = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { conversationId } = req.params;
    const { content, attachments } = req.body;
    const senderId = req.user.id;

    // Validate conversation ID
    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({ message: 'Invalid conversation ID' });
    }

    // Find conversation and check if user is a participant
    const conversation = await Conversation.findOne({
      _id: conversationId,
      'participants.user': senderId
    });

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found or you do not have access' });
    }

    // Create new message
    const message = new Message({
      conversation: conversationId,
      sender: senderId,
      content,
      attachments: attachments || [],
      readBy: [{ user: senderId }]
    });

    await message.save();

    // Update conversation with last message and increment unread count for other participants
    await Conversation.updateOne(
      { _id: conversationId },
      {
        $set: {
          lastMessage: {
            content,
            sender: senderId,
            timestamp: new Date()
          },
          updatedAt: new Date()
        }
      }
    );

    // Increment unread count for other participants
    await Conversation.updateMany(
      { 
        _id: conversationId, 
        'participants.user': { $ne: senderId } 
      },
      { $inc: { 'participants.$.unreadCount': 1 } }
    );

    // Populate message data
    const populatedMessage = await Message.findById(message._id)
      .populate('sender', 'name avatar role');

    res.status(201).json({
      message: 'Message sent successfully',
      data: populatedMessage
    });
  } catch (error) {
    console.error('Error sending message:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Mark conversation as read
exports.markAsRead = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    // Update user's last seen and reset unread count
    const result = await Conversation.updateOne(
      { _id: conversationId, 'participants.user': userId },
      {
        $set: {
          'participants.$.lastSeen': new Date(),
          'participants.$.unreadCount': 0
        }
      }
    );

    if (result.nModified === 0) {
      return res.status(404).json({ message: 'Conversation not found or you do not have access' });
    }

    res.json({
      message: 'Conversation marked as read'
    });
  } catch (error) {
    console.error('Error marking conversation as read:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Archive a conversation
exports.archiveConversation = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const userId = req.user.id;

    // Find conversation and check if user is a participant
    const conversation = await Conversation.findOne({
      _id: conversationId,
      'participants.user': userId
    });

    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found or you do not have access' });
    }

    // Update conversation status
    conversation.status = 'archived';
    await conversation.save();

    res.json({
      message: 'Conversation archived successfully'
    });
  } catch (error) {
    console.error('Error archiving conversation:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};