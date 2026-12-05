const express = require('express');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

const router = express.Router();

// GET /api/notifications
router.get('/', protect, async (req, res) => {
  try {
    const notifications = await Notification.find({ recipient: req.user._id })
      .sort({ createdAt: -1 })
      .limit(40)
      .populate('actor', 'username avatarUrl');
    res.json({ notifications });
  } catch (error) {
    res.status(500).json({ message: 'Error loading notifications' });
  }
});

// PUT /api/notifications/read-all
router.put('/read-all', protect, async (req, res) => {
  try {
    await Notification.updateMany({ recipient: req.user._id, read: false }, { read: true });
    res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    res.status(500).json({ message: 'Error updating notifications' });
  }
});

// PUT /api/notifications/:id/toggle
router.put('/:id/toggle', protect, async (req, res) => {
  try {
    const notif = await Notification.findOne({ _id: req.params.id, recipient: req.user._id });
    if (!notif) return res.status(404).json({ message: 'Notification not found' });
    notif.read = !notif.read;
    await notif.save();
    res.json({ notification: notif });
  } catch (error) {
    res.status(500).json({ message: 'Error toggling notification' });
  }
});

module.exports = router;
