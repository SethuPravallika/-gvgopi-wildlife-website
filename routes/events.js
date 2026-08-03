// routes/events.js
// Conferences, seminars, teaching, workshops, fieldwork - each can carry
// any number of photos/videos, shown as a scrolling gallery on the public site.
const express = require('express');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { upload, toPublicPath } = require('../middleware/upload');
const fs = require('fs');
const path = require('path');

const router = express.Router();

function attachMedia(event) {
  const media = db.prepare('SELECT * FROM media WHERE event_id = ? ORDER BY sort_order ASC, id ASC')
    .all(event.id);
  return { ...event, media };
}

// GET /api/events  (public) - optional filters: ?type=conference&status=upcoming
router.get('/', (req, res) => {
  const { type, status } = req.query;
  let query = 'SELECT * FROM events WHERE 1=1';
  const params = [];
  if (type) { query += ' AND event_type = ?'; params.push(type); }
  if (status) { query += ' AND status = ?'; params.push(status); }
  query += ' ORDER BY event_date DESC, sort_order ASC, id DESC';

  const rows = db.prepare(query).all(...params);
  res.json(rows.map(attachMedia));
});

// GET /api/events/:id  (public)
router.get('/:id', (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  res.json(attachMedia(event));
});

// POST /api/events  (admin only) - create a conference/seminar/teaching/etc. entry
router.post('/', requireAuth, (req, res) => {
  const { title, event_type, status, location, description, event_date, end_date, sort_order } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required.' });

  const info = db.prepare(`
    INSERT INTO events (title, event_type, status, location, description, event_date, end_date, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    title, event_type || 'conference', status || 'past', location || null,
    description || null, event_date || null, end_date || null, sort_order || 0
  );

  res.status(201).json(attachMedia(db.prepare('SELECT * FROM events WHERE id = ?').get(info.lastInsertRowid)));
});

// PUT /api/events/:id  (admin only) - update details, e.g. move "upcoming" -> "ongoing" -> "past"
router.put('/:id', requireAuth, (req, res) => {
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Event not found.' });

  const { title, event_type, status, location, description, event_date, end_date, sort_order } = req.body;

  db.prepare(`
    UPDATE events SET title=?, event_type=?, status=?, location=?, description=?,
      event_date=?, end_date=?, sort_order=?, updated_at=CURRENT_TIMESTAMP WHERE id=?
  `).run(
    title ?? existing.title, event_type ?? existing.event_type, status ?? existing.status,
    location ?? existing.location, description ?? existing.description,
    event_date ?? existing.event_date, end_date ?? existing.end_date,
    sort_order ?? existing.sort_order, req.params.id
  );

  res.json(attachMedia(db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id)));
});

// DELETE /api/events/:id  (admin only) - also removes its media rows (and files)
router.delete('/:id', requireAuth, (req, res) => {
  const existing = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Event not found.' });

  const mediaRows = db.prepare('SELECT * FROM media WHERE event_id = ?').all(req.params.id);
  mediaRows.forEach(deleteFileForMediaRow);

  db.prepare('DELETE FROM events WHERE id = ?').run(req.params.id); // media cascades
  res.json({ message: 'Event and its media deleted.' });
});

// POST /api/events/:id/media  (admin only) - upload one or more photos/videos
// Accepts large files streamed straight to disk (see middleware/upload.js).
router.post('/:id/media', requireAuth, upload.array('files', 20), (req, res) => {
  const event = db.prepare('SELECT * FROM events WHERE id = ?').get(req.params.id);
  if (!event) return res.status(404).json({ error: 'Event not found.' });
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({ error: 'No files received.' });
  }

  const captions = Array.isArray(req.body.captions) ? req.body.captions : [req.body.captions];
  const insert = db.prepare(`
    INSERT INTO media (event_id, media_type, file_path, caption, sort_order)
    VALUES (?, ?, ?, ?, ?)
  `);

  const inserted = req.files.map((file, i) => {
    const mediaType = file.mimetype.startsWith('video/') ? 'video' : 'photo';
    const publicPath = toPublicPath(file.path);
    const info = insert.run(event.id, mediaType, publicPath, captions[i] || null, i);
    return db.prepare('SELECT * FROM media WHERE id = ?').get(info.lastInsertRowid);
  });

  res.status(201).json(inserted);
});

// DELETE /api/media/:mediaId  (admin only) - remove a single photo/video
router.delete('/media/:mediaId', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM media WHERE id = ?').get(req.params.mediaId);
  if (!row) return res.status(404).json({ error: 'Media item not found.' });

  deleteFileForMediaRow(row);
  db.prepare('DELETE FROM media WHERE id = ?').run(req.params.mediaId);
  res.json({ message: 'Media item deleted.' });
});

function deleteFileForMediaRow(row) {
  try {
    const absPath = path.join(__dirname, '..', row.file_path.replace(/^\//, ''));
    if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
  } catch (err) {
    console.warn('Could not delete media file from disk:', err.message);
  }
}

module.exports = router;
