const express = require('express');
const Report = require('../models/Report');
const Post = require('../models/Post');
const User = require('../models/User');
const { protect, adminOnly } = require('../middleware/auth');

const router = express.Router();

// POST /api/reports (any authenticated user can report a post or user)
router.post('/', protect, async (req, res) => {
  try {
    const { targetType, targetId, reason } = req.body;
    if (!targetType || !targetId || !reason?.trim()) {
      return res.status(400).json({ message: 'targetType, targetId, and reason are required' });
    }
    const report = await Report.create({
      reporter: req.user._id,
      targetType,
      targetId,
      reason: reason.trim(),
    });
    res.status(201).json({ report, message: 'Report submitted for moderation review' });
  } catch (error) {
    res.status(500).json({ message: 'Error submitting report' });
  }
});

// GET /api/reports (admin only)
router.get('/', protect, adminOnly, async (req, res) => {
  try {
    const reports = await Report.find()
      .sort({ createdAt: -1 })
      .populate('reporter', 'username');
    res.json({ reports });
  } catch (error) {
    res.status(500).json({ message: 'Error loading reports' });
  }
});

// PUT /api/reports/:id/action (admin only: remove_post, suspend_user, dismiss)
router.put('/:id/action', protect, adminOnly, async (req, res) => {
  try {
    const { action } = req.body;
    const report = await Report.findById(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });

    if (action === 'remove_post' && report.targetType === 'post') {
      await Post.findByIdAndDelete(report.targetId);
      report.status = 'action_taken';
    } else if (action === 'suspend_user') {
      const userId = report.targetType === 'user' ? report.targetId : (await Post.findById(report.targetId))?.author;
      if (userId) {
        await User.findByIdAndUpdate(userId, { isSuspended: true });
      }
      report.status = 'action_taken';
    } else if (action === 'dismiss') {
      report.status = 'dismissed';
    } else {
      report.status = 'reviewed';
    }

    await report.save();
    res.json({ report, message: 'Moderation action applied' });
  } catch (error) {
    res.status(500).json({ message: 'Error applying moderation action' });
  }
});

module.exports = router;
