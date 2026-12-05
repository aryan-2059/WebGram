# WebGram — Social Media & Community Platform

Full-stack Capstone Project built with **Next.js (React)**, **Express.js**, and **MongoDB (Mongoose)**.

## Features

- **Authentication & Onboarding**:

  - Register with Email, Phone Number, Password, Date of Birth, and unique Username (`minLength = 5`, live availability check).
  - Post-registration Bio setup before entering the main platform.
  - Sign in with **Username OR Phone Number** + Password.
- **Posts & Media**:
  - Upload photos/videos from device (`png`, `jpg`, `jpeg`, `heic`, `webp`, `gif`, `mov`, `mp4`, `webm`) with captions.
  - Home Feed showing posts from followed friends & yourself.
  - **Red Heart** Like/Unlike toggle with live counts & Comments.
- **Privacy & Connections**:
  - Public / Private account toggle in Settings.
  - Accept/Decline pending follow requests for private accounts.
  - Remove followers & Unfollow users.
- **Inbox**:
  - Direct plain-text & emoji messaging with friends.
- **Theme & Responsiveness**:
  - Lime Green (`#84cc16` / `#a3e635`) & Charcoal/Stone palette with **Dark / Light Mode** toggle.
  - Responsive layout (desktop sidebar + mobile bottom navigation).

## Setup & Run Locally

### 1. Backend (`server/`)

```bash

cd server
npm install
# Configure MONGODB_URI in server/.env (local MongoDB or MongoDB Atlas)
npm run seed   # Optional: seeds demo users, posts, and messages
npm run dev    # Starts Express API on http://localhost:5000
```

### 2. Frontend (`client/`)

```bash

cd client
npm install
npm run dev    # Starts Next.js app on http://localhost:3000
```

## Demo Credentials (after `npm run seed`)

- **Username**: `aryan_dev` (or phone `9876543210`) | **Password**: `password123`
- **Username**: `priya_clicks` (Private account) | **Password**: `password123`
- **Username**: `rahul_codes` | **Password**: `password123`
- **Admin**: `webgram_admin` | **Password**: `password123`
