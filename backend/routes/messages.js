const express = require('express');
const { body, validationResult } = require('express-validator');
const Message = require('../models/Message');
const { protect } = require('../middleware/auth');

const router = express.Router();

// @desc    Send a message
// @route   POST /api/messages
// @access  Private
router.post('/', protect, [
  body('chatId').notEmpty().withMessage('Chat ID is required'),
  body('content.text').notEmpty().withMessage('Message content is required'),
  body('recipients').isArray({ min: 1 }).withMessage('At least one recipient is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const messageData = {
      ...req.body,
      sender: req.user._id
    };

    const message = await Message.create(messageData);
    await message.populate('sender', 'firstName lastName avatar userType');

    // Emit real-time message via Socket.io
    const io = req.app.get('io');
    io.to(req.body.chatId).emit('receive_message', message);

    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: { message }
    });

  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to send message',
      error: error.message
    });
  }
});

// @desc    Get chat messages
// @route   GET /api/messages/:chatId
// @access  Private
router.get('/:chatId', protect, async (req, res) => {
  try {
    const { chatId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;

    const messages = await Message.getChatMessages(chatId, page, limit);

    res.json({
      success: true,
      data: { messages }
    });

  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch messages',
      error: error.message
    });
  }
});

module.exports = router;