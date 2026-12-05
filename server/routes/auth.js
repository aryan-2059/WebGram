const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const router = express.Router();

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

const sanitizeUser = (user) => ({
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
  followersCount: user.followers?.length || 0,
  followingCount: user.following?.length || 0,
  followRequestsCount: user.followRequests?.length || 0,
  createdAt: user.createdAt,
});

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { email, phone, password, username, dob } = req.body;

    if (!email || !phone || !password || !username || !dob) {
      return res.status(400).json({ message: 'All fields (email, phone, password, username, dob) are required' });
    }

    const cleanUsername = username.trim().toLowerCase();
    if (cleanUsername.length < 5) {
      return res.status(400).json({ message: 'Username must be at least 5 characters long' });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters long' });
    }

    const existingUsername = await User.findOne({ username: cleanUsername });
    if (existingUsername) {
      return res.status(409).json({ message: 'Username is already taken' });
    }

    const existingEmail = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingEmail) {
      return res.status(409).json({ message: 'Email is already registered' });
    }

    const existingPhone = await User.findOne({ phone: phone.trim() });
    if (existingPhone) {
      return res.status(409).json({ message: 'Phone number is already registered' });
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      username: cleanUsername,
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      passwordHash,
      dob: new Date(dob),
    });

    res.status(201).json({
      token: generateToken(user._id),
      user: sanitizeUser(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error during registration' });
  }
});

// GET /api/auth/check-username?username=...
router.get('/check-username', async (req, res) => {
  try {
    const { username } = req.query;
    if (!username || username.trim().length < 5) {
      return res.json({ available: false, message: 'Username must be at least 5 characters' });
    }
    const exists = await User.findOne({ username: username.trim().toLowerCase() });
    res.json({ available: !exists });
  } catch (error) {
    res.status(500).json({ message: 'Error checking username' });
  }
});

// POST /api/auth/login (supports username OR phone number + password)
router.post('/login', async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ message: 'Username/Phone and password are required' });
    }

    const cleanId = identifier.trim().toLowerCase();
    const user = await User.findOne({
      $or: [{ username: cleanId }, { phone: identifier.trim() }],
    });

    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({
      token: generateToken(user._id),
      user: sanitizeUser(user),
    });
  } catch (error) {
    res.status(500).json({ message: error.message || 'Server error during login' });
  }
});

// GET /api/auth/me
router.get('/me', protect, async (req, res) => {
  res.json({ user: sanitizeUser(req.user) });
});

module.exports = router;
