// routes/settings.js
// The reply-from email is configured once in .env (REPLY_FROM_EMAIL) and is
// not editable or stored anywhere else — this route only reads it out for
// the admin dashboard to use when composing a reply.
const express = require('express');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// GET /api/settings  (admin only) - read-only
router.get('/', requireAuth, (req, res) => {
  res.json({ reply_from_email: process.env.REPLY_FROM_EMAIL || '' });
});

module.exports = router;
