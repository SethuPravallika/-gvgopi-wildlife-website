// routes/contact.js
const express = require('express');
const rateLimit = require('express-rate-limit');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { error: 'Too many messages sent from this connection. Please try again later.' }
});

// POST /api/contact  (public) - visitors reach out through the Contact section
router.post('/', contactLimiter, (req, res) => {
  const { name, email, subject, message } = req.body;
  if (!name || !email || !message) {
    return res.status(400).json({ error: 'Name, email and message are required.' });
  }
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(email)) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }

  db.prepare(`
    INSERT INTO messages (name, email, subject, message) VALUES (?, ?, ?, ?)
  `).run(name.trim(), email.trim(), (subject || '').trim(), message.trim());

  res.status(201).json({ message: 'Thank you — your message has been sent to Dr. Gopi.' });
});

// GET /api/contact/messages  (admin only) - read the inbox, newest to oldest
router.get('/messages', requireAuth, (req, res) => {
  const rows = db.prepare('SELECT * FROM messages ORDER BY created_at DESC').all();
  res.json(rows);
});

// PUT /api/contact/messages/:id/read  (admin only) - mark as read
router.put('/messages/:id/read', requireAuth, (req, res) => {
  db.prepare('UPDATE messages SET is_read = 1 WHERE id = ?').run(req.params.id);
  res.json({ message: 'Marked as read.' });
});

// DELETE /api/contact/messages/:id  (admin only)
router.delete('/messages/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM messages WHERE id = ?').run(req.params.id);
  res.json({ message: 'Message deleted.' });
});

module.exports = router;
