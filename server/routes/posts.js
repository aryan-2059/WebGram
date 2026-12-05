const express = require('express');
const Post = require('../models/Post');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');
const upload = require('../middleware/upload');

const router = express.Router();

const BLOCKED_WORDS = ['spam', 'scam', 'phishing'];
const hasBlockedWord = (text = '') =>
  BLOCKED_WORDS.some((w) => text.toLowerCase().includes(w));

const formatPost = (post, currentUserId) => ({
  _id: post._id,
  author: post.author,
  caption: post.caption,
  mediaUrl: post.mediaUrl,
  mediaType: post.mediaType,
  likesCount: post.likes.length,
  isLiked: post.likes.some((id) => id.toString() === currentUserId.toString()),
  commentsCount: post.comments.length,
  comments: post.comments.map((c) => ({
    _id: c._id,
    user: c.user,
    text: c.text,
    createdAt: c.createdAt,
  })),
  createdAt: post.createdAt,
});

// POST /api/posts (create post with optional media + caption)
router.post('/', protect, upload.single('media'), async (req, res) => {
  try {
    const caption = (req.body.caption || '').trim();
    if (!req.file && !caption) {
      return res.status(400).json({ message: 'Please provide media or a caption' });
    }
    if (hasBlockedWord(caption)) {
      return res.status(400).json({ message: 'Post contains blocked or spam words' });
    }

    let mediaUrl = '';
    let mediaType = 'none';

    if (req.file) {
      mediaUrl = `/uploads/${req.file.filename}`;
      const ext = req.file.originalname.split('.').pop().toLowerCase();
      const videoExts = ['mp4', 'mov', 'm4v', 'webm'];
      mediaType = req.file.mimetype.startsWith('video/') || videoExts.includes(ext) ? 'video' : 'image';
    }

    const post = await Post.create({
      author: req.user._id,
      caption,
      mediaUrl,
      mediaType,
    });

    const populated = await Post.findById(post._id)
      .populate('author', 'username avatarUrl isPrivate')
      .populate('comments.user', 'username avatarUrl');

    res.status(201).json({ post: formatPost(populated, req.user._id) });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Error creating post' });
  }
});

// GET /api/posts/feed (posts from followed users + self)
router.get('/feed', protect, async (req, res) => {
  try {
    const currentUser = await User.findById(req.user._id).select('following');
    const authorIds = [...(currentUser.following || []), req.user._id];

    const posts = await Post.find({ author: { $in: authorIds } })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('author', 'username avatarUrl isPrivate')
      .populate('comments.user', 'username avatarUrl');

    res.json({ posts: posts.map((p) => formatPost(p, req.user._id)) });
  } catch (error) {
    res.status(500).json({ message: 'Error loading feed' });
  }
});

// GET /api/posts/explore (public posts from all users)
router.get('/explore', protect, async (req, res) => {
  try {
    const publicUsers = await User.find({ isPrivate: false }).select('_id');
    const publicIds = publicUsers.map((u) => u._id);

    const posts = await Post.find({ author: { $in: publicIds } })
      .sort({ createdAt: -1 })
      .limit(50)
      .populate('author', 'username avatarUrl isPrivate')
      .populate('comments.user', 'username avatarUrl');

    res.json({ posts: posts.map((p) => formatPost(p, req.user._id)) });
  } catch (error) {
    res.status(500).json({ message: 'Error loading explore posts' });
  }
});

// GET /api/posts/user/:userId
router.get('/user/:userId', protect, async (req, res) => {
  try {
    const targetUser = await User.findById(req.params.userId);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found' });
    }

    const isSelf = targetUser._id.toString() === req.user._id.toString();
    const isFollowing = targetUser.followers.some((id) => id.toString() === req.user._id.toString());

    if (targetUser.isPrivate && !isSelf && !isFollowing) {
      return res.status(403).json({ message: 'This account is private' });
    }

    const posts = await Post.find({ author: req.params.userId })
      .sort({ createdAt: -1 })
      .populate('author', 'username avatarUrl isPrivate')
      .populate('comments.user', 'username avatarUrl');

    res.json({ posts: posts.map((p) => formatPost(p, req.user._id)) });
  } catch (error) {
    res.status(500).json({ message: 'Error loading user posts' });
  }
});

// POST /api/posts/:id/like (toggle like)
router.post('/:id/like', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const alreadyLiked = post.likes.some((id) => id.toString() === req.user._id.toString());
    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => id.toString() !== req.user._id.toString());
    } else {
      post.likes.push(req.user._id);
      if (post.author.toString() !== req.user._id.toString()) {
        await Notification.create({
          recipient: post.author,
          actor: req.user._id,
          type: 'like',
          post: post._id,
          message: 'liked your post',
        });
      }
    }

    await post.save();
    res.json({
      likesCount: post.likes.length,
      isLiked: !alreadyLiked,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error toggling like' });
  }
});

// POST /api/posts/:id/comments
router.post('/:id/comments', protect, async (req, res) => {
  try {
    const text = (req.body.text || '').trim();
    if (!text) {
      return res.status(400).json({ message: 'Comment text is required' });
    }
    if (hasBlockedWord(text)) {
      return res.status(400).json({ message: 'Comment contains blocked or spam words' });
    }

    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    post.comments.push({ user: req.user._id, text });
    await post.save();

    if (post.author.toString() !== req.user._id.toString()) {
      await Notification.create({
        recipient: post.author,
        actor: req.user._id,
        type: 'comment',
        post: post._id,
        message: 'commented on your post',
      });
    }

    const populated = await Post.findById(post._id).populate('comments.user', 'username avatarUrl');
    const newComment = populated.comments[populated.comments.length - 1];

    res.status(201).json({
      comment: {
        _id: newComment._id,
        user: newComment.user,
        text: newComment.text,
        createdAt: newComment.createdAt,
      },
      commentsCount: populated.comments.length,
    });
  } catch (error) {
    res.status(500).json({ message: 'Error adding comment' });
  }
});

// PUT /api/posts/:id (edit post caption)
router.put('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ message: 'Post not found' });
    if (post.author.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Not authorized to edit this post' });
    }
    const caption = (req.body.caption || '').trim();
    if (hasBlockedWord(caption)) {
      return res.status(400).json({ message: 'Post contains blocked or spam words' });
    }
    post.caption = caption;
    await post.save();
    res.json({ caption: post.caption });
  } catch (error) {
    res.status(500).json({ message: 'Error updating post' });
  }
});

// POST /api/posts/:id/bookmark (toggle save/bookmark)
router.post('/:id/bookmark', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const exists = user.bookmarks.some((id) => id.toString() === req.params.id);
    if (exists) {
      user.bookmarks = user.bookmarks.filter((id) => id.toString() !== req.params.id);
    } else {
      user.bookmarks.push(req.params.id);
    }
    await user.save();
    res.json({ bookmarked: !exists });
  } catch (error) {
    res.status(500).json({ message: 'Error toggling bookmark' });
  }
});

// DELETE /api/posts/:id
router.delete('/:id', protect, async (req, res) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) {
      return res.status(404).json({ message: 'Post not found' });
    }

    if (post.author.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized to delete this post' });
    }

    await post.deleteOne();
    res.json({ message: 'Post deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Error deleting post' });
  }
});

module.exports = router;
