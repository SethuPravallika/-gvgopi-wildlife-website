// server.js
// ---------------------------------------------------------------
// Entry point. Serves the public website, the admin dashboard, and
// the JSON API that both of them talk to.
// ---------------------------------------------------------------
require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

if (!process.env.JWT_SECRET) {
  console.error('\n[Config error] JWT_SECRET is missing. Copy .env.example to .env and set it.\n');
  process.exit(1);
}

const app = express();

app.use(cors());
app.use(express.json({ limit: '25mb' }));       // JSON bodies (form fields, not big files)
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// Serve uploaded media (photos/videos/PDFs) and the static frontend.
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use(express.static(path.join(__dirname, 'public')));

// ----- API routes -----
app.use('/api/auth', require('./routes/auth'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/publications', require('./routes/publications'));
app.use('/api/awards', require('./routes/awards'));
app.use('/api/achievements', require('./routes/achievements'));
app.use('/api/events', require('./routes/events'));
app.use('/api/contact', require('./routes/contact'));
app.use('/api/settings', require('./routes/settings'));

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

// Friendly URL for the admin dashboard.
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

// Unmatched API or upload requests should 404 as JSON, not fall back to the homepage.
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
app.use('/uploads', (req, res) => res.status(404).json({ error: 'File not found.' }));

// Fallback to the public homepage for any other unmatched route (simple SPA-style routing).
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Central error handler (also catches Multer "file too large" errors).
app.use((err, req, res, next) => {
  console.error(err);
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(413).json({ error: 'File is larger than the allowed upload size. Increase MAX_UPLOAD_MB in .env if needed.' });
  }
  res.status(err.status || 500).json({ error: err.message || 'Something went wrong on the server.' });
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
  console.log(`\n  Dr. G.V. Gopi — website server running`);
  console.log(`  Public site:   http://localhost:${PORT}`);
  console.log(`  Admin login:   http://localhost:${PORT}/admin\n`);
});
