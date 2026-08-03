// routes/publications.js
const express = require('express');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { upload, toPublicPath } = require('../middleware/upload');

const router = express.Router();

// GET /api/publications  (public) - always newest to oldest by year;
// sort_order (from the admin ↑ ↓ buttons) only breaks ties within the same year.
router.get('/', (req, res) => {
  const rows = db.prepare(`
    SELECT * FROM publications
    ORDER BY year DESC, sort_order ASC, id DESC
  `).all();
  res.json(rows);
});

// POST /api/publications  (admin only)
router.post('/', requireAuth, (req, res) => {
  const { authors, title, journal, year, volume_info, doi_url, featured, sort_order } = req.body;
  if (!authors || !title) {
    return res.status(400).json({ error: 'Authors and title are required.' });
  }
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS m FROM publications').get().m;
  const nextOrder = (sort_order !== undefined && sort_order !== '') ? Number(sort_order) : maxOrder + 1;

  const info = db.prepare(`
    INSERT INTO publications (authors, title, journal, year, volume_info, doi_url, featured, sort_order)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(authors, title, journal || null, year || null, volume_info || null, doi_url || null,
         featured ? 1 : 0, nextOrder);

  const row = db.prepare('SELECT * FROM publications WHERE id = ?').get(info.lastInsertRowid);
  res.status(201).json(row);
});

// PUT /api/publications/reorder  (admin only) - body: { order: [id, id, id, ...] } in the desired display order.
// Must be registered before "/:id" or the literal word "reorder" would be swallowed as an :id.
router.put('/reorder', requireAuth, (req, res) => {
  const { order } = req.body;
  if (!Array.isArray(order) || !order.length) {
    return res.status(400).json({ error: 'order must be a non-empty array of publication ids.' });
  }
  const update = db.prepare('UPDATE publications SET sort_order = ? WHERE id = ?');
  const applyOrder = db.transaction((ids) => { ids.forEach((id, index) => update.run(index, id)); });
  applyOrder(order);
  res.json({ message: 'Order updated.' });
});

// PUT /api/publications/:id  (admin only)
router.put('/:id', requireAuth, (req, res) => {
  const { authors, title, journal, year, volume_info, doi_url, featured, sort_order } = req.body;
  const existing = db.prepare('SELECT * FROM publications WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Publication not found.' });

  db.prepare(`
    UPDATE publications SET authors=?, title=?, journal=?, year=?, volume_info=?, doi_url=?,
      featured=?, sort_order=? WHERE id=?
  `).run(
    authors ?? existing.authors, title ?? existing.title, journal ?? existing.journal,
    year ?? existing.year, volume_info ?? existing.volume_info, doi_url ?? existing.doi_url,
    featured !== undefined ? (featured ? 1 : 0) : existing.featured,
    sort_order ?? existing.sort_order, req.params.id
  );

  res.json(db.prepare('SELECT * FROM publications WHERE id = ?').get(req.params.id));
});

// POST /api/publications/:id/pdf  (admin only) - attach a locally-uploaded PDF
router.post('/:id/pdf', requireAuth, upload.single('pdf'), (req, res) => {
  const existing = db.prepare('SELECT * FROM publications WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Publication not found.' });
  if (!req.file) return res.status(400).json({ error: 'No PDF received.' });

  const publicPath = toPublicPath(req.file.path);
  db.prepare('UPDATE publications SET pdf_file = ? WHERE id = ?').run(publicPath, req.params.id);
  res.json(db.prepare('SELECT * FROM publications WHERE id = ?').get(req.params.id));
});

// DELETE /api/publications/:id  (admin only)
router.delete('/:id', requireAuth, (req, res) => {
  const existing = db.prepare('SELECT * FROM publications WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Publication not found.' });
  db.prepare('DELETE FROM publications WHERE id = ?').run(req.params.id);
  res.json({ message: 'Publication deleted.' });
});

module.exports = router;
