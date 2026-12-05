const express = require('express');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

// GET /api/users/search?q=...
router.get('/search', protect, async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const filter = q
      ? { username: { $regex: q, $options: 'i' }, _id: { $ne: req.user._id } }
      : { _id: { $ne: req.user._id } };

    const users = await User.find(filter)
      .select('username bio avatarUrl isPrivate followers following followRequests')
      .limit(20);

    const formatted = users.map((u) => ({
      _id: u._id,
      username: u.username,
      bio: u.bio,
      avatarUrl: u.avatarUrl,
      isPrivate: u.isPrivate,
      followersCount: u.followers.length,
      followingCount: u.following.length,
      isFollowing: u.followers.some((id) => id.toString() === req.user._id.toString()),
      hasRequested: u.followRequests.some((id) => id.toString() === req.user._id.toString()),
    }));

    res.json({ users: formatted });
  } catch (error) {
    res.status(500).json({ message: 'Error searching users' });
  }
});

// PUT /api/users/profile (update bio, avatar, theme, isPrivate)
router.put('/profile', protect, upload.single('avatar'), async (req, res) => {
  try {
    const { bio, theme, isPrivate } = req.body;
    const updates = {};

    if (typeof bio === 'string') updates.bio = bio.trim().slice(0, 200);
    if (theme === 'light' || theme === 'dark') updates.theme = theme;
    if (typeof isPrivate === 'boolean') updates.isPrivate = isPrivate;
    if (typeof isPrivate === 'string') updates.isPrivate = isPrivate === 'true';
    if (req.file) updates.avatarUrl = `/uploads/${req.file.filename}`;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true }).select('-passwordHash');
    res.json({
      user: {
        _id: user._id,
        username: user.username,
        email: user.email,
        phone: user.phone,
        dob: user.dob,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        isPrivate: user.isPrivate,
        theme: user.theme,
        role: user.role,
        followersCount: user.followers.length,
        followingCount: user.following.length,
        followRequestsCount: user.followRequests.length,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Error updating profile' });
  }
});

// GET /api/users/requests (pending follow requests for current user)
router.get('/requests', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('followRequests', 'username bio avatarUrl')
      .select('followRequests');
    res.json({ requests: user.followRequests || [] });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching follow requests' });
  }
});

// GET /api/users/connections (followers & following lists for current user)
router.get('/connections', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .populate('followers', 'username bio avatarUrl isPrivate')
      .populate('following', 'username bio avatarUrl isPrivate')
      .select('followers following');
    res.json({
      followers: user.followers || [],
      following: user.following || [],
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching connections' });
  }
});

// POST /api/users/:id/follow
router.post('/:id/follow', protect, async (req, res) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot follow yourself' });
    }

    const target = await User.findById(req.params.id);
    if (!target) {
      return res.status(404).json({ message: 'User not found' });
    }

    const alreadyFollowing = target.followers.some((id) => id.toString() === req.user._id.toString());
    if (alreadyFollowing) {
      return res.json({ status: 'following', message: 'Already following' });
    }

    if (target.isPrivate) {
      const alreadyRequested = target.followRequests.some((id) => id.toString() === req.user._id.toString());
      if (!alreadyRequested) {
        target.followRequests.push(req.user._id);
        await target.save();
      }
      return res.json({ status: 'requested', message: 'Follow request sent' });
    }

    target.followers.push(req.user._id);
    await target.save();

    await User.findByIdAndUpdate(req.user._id, { $addToSet: { following: target._id } });

    res.json({ status: 'following', message: `Now following @${target.username}` });
  } catch (error) {
    res.status(500).json({ message: 'Error following user' });
  }
});

// POST /api/users/:id/unfollow
router.post('/:id/unfollow', protect, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.params.id, {
      $pull: { followers: req.user._id, followRequests: req.user._id },
    });
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { following: req.params.id },
    });
    res.json({ status: 'unfollowed', message: 'Unfollowed user' });
  } catch (error) {
    res.status(500).json({ message: 'Error unfollowing user' });
  }
});

// POST /api/users/requests/:requesterId/accept
router.post('/requests/:requesterId/accept', protect, async (req, res) => {
  try {
    const { requesterId } = req.params;
    const currentUser = await User.findById(req.user._id);

    const hasRequest = currentUser.followRequests.some((id) => id.toString() === requesterId);
    if (!hasRequest) {
      return res.status(404).json({ message: 'Follow request not found' });
    }

    currentUser.followRequests = currentUser.followRequests.filter((id) => id.toString() !== requesterId);
    if (!currentUser.followers.some((id) => id.toString() === requesterId)) {
      currentUser.followers.push(requesterId);
    }
    await currentUser.save();

    await User.findByIdAndUpdate(requesterId, { $addToSet: { following: req.user._id } });

    res.json({ message: 'Follow request accepted' });
  } catch (error) {
    res.status(500).json({ message: 'Error accepting follow request' });
  }
});

// POST /api/users/requests/:requesterId/reject
router.post('/requests/:requesterId/reject', protect, async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, {
      $pull: { followRequests: req.params.requesterId },
    });
    res.json({ message: 'Follow request declined' });
  } catch (error) {
    res.status(500).json({ message: 'Error declining follow request' });
  }
});

// DELETE /api/users/followers/:followerId (remove a follower)
router.delete('/followers/:followerId', protect, async (req, res) => {
  try {
    const { followerId } = req.params;
    await User.findByIdAndUpdate(req.user._id, { $pull: { followers: followerId } });
    await User.findByIdAndUpdate(followerId, { $pull: { following: req.user._id } });
    res.json({ message: 'Follower removed' });
  } catch (error) {
    res.status(500).json({ message: 'Error removing follower' });
  }
});

// GET /api/users/:username (public/private profile view)
router.get('/:username', protect, async (req, res) => {
  try {
    const user = await User.findOne({ username: req.params.username.toLowerCase() }).select(
      'username bio avatarUrl isPrivate followers following followRequests createdAt'
    );
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isSelf = user._id.toString() === req.user._id.toString();
    const isFollowing = user.followers.some((id) => id.toString() === req.user._id.toString());
    const hasRequested = user.followRequests.some((id) => id.toString() === req.user._id.toString());

    res.json({
      profile: {
        _id: user._id,
        username: user.username,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        isPrivate: user.isPrivate,
        followersCount: user.followers.length,
        followingCount: user.following.length,
        isSelf,
        isFollowing,
        hasRequested,
        canViewPosts: isSelf || !user.isPrivate || isFollowing,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Error loading profile' });
  }
});

module.exports = router;
