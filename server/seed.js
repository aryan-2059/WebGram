require('dns').setServers(['8.8.8.8', '8.8.4.4']);
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Post = require('./models/Post');
const Message = require('./models/Message');

const seed = async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB for seeding...');

  await User.deleteMany({});
  await Post.deleteMany({});
  await Message.deleteMany({});

  const passwordHash = await bcrypt.hash('password123', 10);

  const [aryan, priya, rahul, admin] = await User.create([
    {
      username: 'aryan_dev',
      email: 'aryan@webgram.app',
      phone: '9876543210',
      passwordHash,
      dob: new Date('2003-05-15'),
      bio: 'Building WebGram with Lime & Charcoal vibes 🍋⚡',
      isPrivate: false,
      theme: 'dark',
      role: 'user',
    },
    {
      username: 'priya_clicks',
      email: 'priya@webgram.app',
      phone: '9876543211',
      passwordHash,
      dob: new Date('2004-08-21'),
      bio: 'Street photography & coffee ☕📸',
      isPrivate: true,
      theme: 'light',
      role: 'user',
    },
    {
      username: 'rahul_codes',
      email: 'rahul@webgram.app',
      phone: '9876543212',
      passwordHash,
      dob: new Date('2002-11-03'),
      bio: 'Full-stack developer | MongoDB + React 🚀',
      isPrivate: false,
      theme: 'dark',
      role: 'user',
    },
    {
      username: 'webgram_admin',
      email: 'admin@webgram.app',
      phone: '9999999999',
      passwordHash,
      dob: new Date('2000-01-01'),
      bio: 'Official WebGram Moderator',
      isPrivate: false,
      theme: 'dark',
      role: 'admin',
    },
  ]);

  // Setup follows
  aryan.following.push(rahul._id);
  rahul.followers.push(aryan._id);

  rahul.following.push(aryan._id);
  aryan.followers.push(rahul._id);

  // Priya is private, Rahul requested to follow Priya
  priya.followRequests.push(rahul._id);

  await Promise.all([aryan.save(), priya.save(), rahul.save()]);

  await Post.create([
    {
      author: aryan._id,
      caption: 'Welcome to WebGram! Fresh lime-green energy, zero clutter. Drop a ❤️ if you like the new look!',
      likes: [rahul._id],
      comments: [{ user: rahul._id, text: 'Looks super clean! 🔥' }],
    },
    {
      author: rahul._id,
      caption: 'Just shipped the Express + MongoDB backend for our Capstone project. Ready for demo! 💻',
      likes: [aryan._id],
      comments: [{ user: aryan._id, text: 'Let’s gooo! 🚀' }],
    },
    {
      author: priya._id,
      caption: 'Private account post: Golden hour from my terrace 🌇',
      likes: [],
      comments: [],
    },
  ]);

  await Message.create([
    { sender: rahul._id, receiver: aryan._id, text: 'Hey Aryan! Ready for the WebGram demo? 😎' },
    { sender: aryan._id, receiver: rahul._id, text: 'Always ready! Check out the new lime theme 🍋' },
  ]);

  console.log('Seeded WebGram database successfully!');
  console.log('Demo accounts (password: password123):');
  console.log('  - aryan_dev (phone: 9876543210)');
  console.log('  - priya_clicks (phone: 9876543211, private account)');
  console.log('  - rahul_codes (phone: 9876543212)');
  console.log('  - webgram_admin (phone: 9999999999, admin)');
  process.exit(0);
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
