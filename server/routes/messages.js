const express = require('express');
const Message = require('../models/Message');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/messages/conversations (list users you've chatted with or can chat with)
router.get('/conversations', protect, async (req, res) => {
  try {
    const messages = await Message.find({
      $or: [{ sender: req.user._id }, { receiver: req.user._id }],
    })
      .sort({ createdAt: -1 })
      .populate('sender', 'username avatarUrl')
      .populate('receiver', 'username avatarUrl');

    const seen = new Map();
    for (const msg of messages) {
      const other =
        msg.sender._id.toString() === req.user._id.toString() ? msg.receiver : msg.sender;
      const otherId = other._id.toString();
      if (!seen.has(otherId)) {
        seen.set(otherId, {
          user: other,
          lastMessage: msg.text,
          lastMessageAt: msg.createdAt,
        });
      }
    }

    res.json({ conversations: Array.from(seen.values()) });
  } catch (error) {
    res.status(500).json({ message: 'Error loading conversations' });
  }
});

// GET /api/messages/:userId (get chat history with specific user)
router.get('/:userId', protect, async (req, res) => {
  try {
    const otherUser = await User.findById(req.params.userId).select('username avatarUrl bio');
    if (!otherUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const messages = await Message.find({
      $or: [
        { sender: req.user._id, receiver: req.params.userId },
        { sender: req.params.userId, receiver: req.user._id },
      ],
    }).sort({ createdAt: 1 });

    res.json({ otherUser, messages });
  } catch (error) {
    res.status(500).json({ message: 'Error loading messages' });
  }
});

// POST /api/messages/:userId (send plain text/emoji message)
router.post('/:userId', protect, async (req, res) => {
  try {
    const text = (req.body.text || '').trim();
    if (!text) {
      return res.status(400).json({ message: 'Message cannot be empty' });
    }

    const receiver = await User.findById(req.params.userId);
    if (!receiver) {
      return res.status(404).json({ message: 'Recipient not found' });
    }

    const message = await Message.create({
      sender: req.user._id,
      receiver: req.params.userId,
      text,
    });

    res.status(201).json({ message });
  } catch (error) {
    res.status(500).json({ message: 'Error sending message' });
  }
});

module.exports = router;
