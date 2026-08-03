// routes/achievements.js
const express = require('express');
const fs = require('fs');
const path = require('path');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { upload, toPublicPath } = require('../middleware/upload');

const router = express.Router();

function deleteUploadedFile(publicPath) {
  try {
    const absPath = path.join(__dirname, '..', publicPath.replace(/^\//, ''));
    if (fs.existsSync(absPath)) fs.unlinkSync(absPath);
  } catch (err) {
    console.warn('Could not delete file from disk:', err.message);
  }
}

// GET /api/achievements  (public) - in the order the admin has arranged them
router.get('/', (req, res) => {
  const rows = db.prepare('SELECT * FROM achievements ORDER BY sort_order ASC, id ASC').all();
  res.json(rows);
});

// POST /api/achievements  (admin only)
router.post('/', requireAuth, upload.single('image'), (req, res) => {
  const { title, year, description, sort_order } = req.body;
  if (!title) return res.status(400).json({ error: 'Title is required.' });

  const image = req.file ? toPublicPath(req.file.path) : null;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS m FROM achievements').get().m;
  const nextOrder = (sort_order !== undefined && sort_order !== '') ? Number(sort_order) : maxOrder + 1;

  const info = db.prepare(`
    INSERT INTO achievements (title, year, description, image, sort_order)
    VALUES (?, ?, ?, ?, ?)
  `).run(title, year || null, description || null, image, nextOrder);

  res.status(201).json(db.prepare('SELECT * FROM achievements WHERE id = ?').get(info.lastInsertRowid));
});

// PUT /api/achievements/reorder  (admin only) - body: { order: [id, id, id, ...] } in the desired display order.
// Registered before "/:id" so the literal word "reorder" is never swallowed as an :id.
router.put('/reorder', requireAuth, (req, res) => {
  const { order } = req.body;
  if (!Array.isArray(order) || !order.length) {
    return res.status(400).json({ error: 'order must be a non-empty array of achievement ids.' });
  }
  const update = db.prepare('UPDATE achievements SET sort_order = ? WHERE id = ?');
  const applyOrder = db.transaction((ids) => { ids.forEach((id, index) => update.run(index, id)); });
  applyOrder(order);
  res.json({ message: 'Order updated.' });
});

// PUT /api/achievements/:id  (admin only)
router.put('/:id', requireAuth, upload.single('image'), (req, res) => {
  const existing = db.prepare('SELECT * FROM achievements WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Achievement not found.' });

  const { title, year, description, sort_order, remove_image } = req.body;
  let image = existing.image;

  if (req.file) {
    image = toPublicPath(req.file.path);
  } else if (remove_image === 'true' || remove_image === '1') {
    image = null;
  }

  // Clean up the old file on disk if it was replaced or removed.
  if (existing.image && existing.image !== image) {
    deleteUploadedFile(existing.image);
  }

  db.prepare(`
    UPDATE achievements SET title=?, year=?, description=?, image=?, sort_order=? WHERE id=?
  `).run(
    title ?? existing.title, year ?? existing.year, description ?? existing.description,
    image, sort_order ?? existing.sort_order, req.params.id
  );

  res.json(db.prepare('SELECT * FROM achievements WHERE id = ?').get(req.params.id));
});

// DELETE /api/achievements/:id  (admin only)
router.delete('/:id', requireAuth, (req, res) => {
  const existing = db.prepare('SELECT * FROM achievements WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Achievement not found.' });
  db.prepare('DELETE FROM achievements WHERE id = ?').run(req.params.id);
  res.json({ message: 'Achievement deleted.' });
});

module.exports = router;
