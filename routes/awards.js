// routes/awards.js
const express = require('express');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { upload, toPublicPath } = require('../middleware/upload');

const router = express.Router();

// GET /api/awards  (public)
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM awards ORDER BY year DESC, sort_order ASC, id DESC').all();
  res.json(rows);
});

// POST /api/awards  (admin only) - accepts an optional image in the same request
router.post('/', requireAuth, upload.single('image'), (req, res) => {
  const { title, awarding_body, year, description, sort_order } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required.' });

  const image = req.file ? toPublicPath(req.file.path) : null;

  const info = db.prepare(`
    INSERT INTO awards (title, awarding_body, year, description, image, sort_order)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(title, awarding_body || null, year || null, description || null, image, sort_order || 0);

  res.status(201).json(db.prepare('SELECT * FROM awards WHERE id = ?').get(info.lastInsertRowid));
});

// PUT /api/awards/:id  (admin only) - optionally replaces the image
router.put('/:id', requireAuth, upload.single('image'), (req, res) => {
  const existing = db.prepare('SELECT * FROM awards WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Award not found.' });

  const { title, awarding_body, year, description, sort_order } = req.body;
  const image = req.file ? toPublicPath(req.file.path) : existing.image;

  db.prepare(`
    UPDATE awards SET title=?, awarding_body=?, year=?, description=?, image=?, sort_order=?
    WHERE id=?
  `).run(
    title ?? existing.title, awarding_body ?? existing.awarding_body, year ?? existing.year,
    description ?? existing.description, image, sort_order ?? existing.sort_order, req.params.id
  );

  res.json(db.prepare('SELECT * FROM awards WHERE id = ?').get(req.params.id));
});

// DELETE /api/awards/:id  (admin only)
router.delete('/:id', requireAuth, (req, res) => {
  const existing = db.prepare('SELECT * FROM awards WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Award not found.' });
  db.prepare('DELETE FROM awards WHERE id = ?').run(req.params.id);
  res.json({ message: 'Award deleted.' });
});

module.exports = router;
