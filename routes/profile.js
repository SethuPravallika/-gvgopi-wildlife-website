// routes/profile.js
// Manages the single "profile" record that powers the Home & About sections.
const express = require('express');
const db = require('../config/db');
const { requireAuth } = require('../middleware/auth');
const { upload, toPublicPath } = require('../middleware/upload');

const router = express.Router();

// Shown on the public site until the admin edits/saves these from the dashboard (Home & About panel).
const DEFAULT_AFFILIATIONS = [
  { label: 'Wildlife Institute of India', url: 'https://www.wii.gov.in' },
  { label: 'Google Scholar', url: 'https://scholar.google.com/citations?user=TyPYTr4AAAAJ&hl=en' },
  { label: 'ResearchGate', url: 'https://www.researchgate.net/profile/Gopi-G-V-2' }
];
const DEFAULT_SOCIAL_LINKS = [
  { platform: 'Email', url: 'mailto:gopigv@wii.gov.in' }
];

function parseProfileRow(row) {
  if (!row) return null;
  return {
    ...row,
    research_interests: safeParse(row.research_interests, []),
    education: safeParse(row.education, []),
    positions: safeParse(row.positions, []),
    memberships: safeParse(row.memberships, []),
    social_links: safeParse(row.social_links, DEFAULT_SOCIAL_LINKS),
    affiliations: safeParse(row.affiliations, DEFAULT_AFFILIATIONS)
  };
}

function safeParse(str, fallback) {
  try { return str ? JSON.parse(str) : fallback; } catch { return fallback; }
}

// GET /api/profile  (public)
router.get('/', (req, res) => {
  const row = db.prepare('SELECT * FROM profile WHERE id = 1').get();
  res.json(parseProfileRow(row));
});

// PUT /api/profile  (admin only) - create or update the single profile row
router.put('/', requireAuth, (req, res) => {
  const {
    full_name, designation, institute, address, phone, email, bio,
    research_interests, education, positions, memberships, social_links, affiliations, hero_tagline, profile_photo
  } = req.body;

  const existing = db.prepare('SELECT id FROM profile WHERE id = 1').get();

  const payload = {
    full_name, designation, institute, address, phone, email, bio,
    research_interests: JSON.stringify(research_interests || []),
    education: JSON.stringify(education || []),
    positions: JSON.stringify(positions || []),
    memberships: JSON.stringify(memberships || []),
    social_links: JSON.stringify(social_links || []),
    affiliations: JSON.stringify(affiliations || []),
    hero_tagline,
    profile_photo
  };

  if (existing) {
    db.prepare(`
      UPDATE profile SET full_name=@full_name, designation=@designation, institute=@institute,
        address=@address, phone=@phone, email=@email, bio=@bio,
        research_interests=@research_interests, education=@education, positions=@positions,
        memberships=@memberships, social_links=@social_links, affiliations=@affiliations, hero_tagline=@hero_tagline,
        profile_photo=COALESCE(@profile_photo, (SELECT profile_photo FROM profile WHERE id = 1)),
        updated_at=CURRENT_TIMESTAMP
      WHERE id = 1
    `).run(payload);
  } else {
    db.prepare(`
      INSERT INTO profile (id, full_name, designation, institute, address, phone, email, bio,
        research_interests, education, positions, memberships, social_links, affiliations, hero_tagline, profile_photo)
      VALUES (1, @full_name, @designation, @institute, @address, @phone, @email, @bio,
        @research_interests, @education, @positions, @memberships, @social_links, @affiliations, @hero_tagline, @profile_photo)
    `).run(payload);
  }

  const row = db.prepare('SELECT * FROM profile WHERE id = 1').get();
  res.json(parseProfileRow(row));
});

// POST /api/profile/photo  (admin only) - upload/replace the profile photo
router.post('/photo', requireAuth, upload.single('photo'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No photo received.' });
  const publicPath = toPublicPath(req.file.path);

  const existing = db.prepare('SELECT id FROM profile WHERE id = 1').get();
  if (existing) {
    db.prepare('UPDATE profile SET profile_photo = ? WHERE id = 1').run(publicPath);
  } else {
    db.prepare('INSERT INTO profile (id, profile_photo) VALUES (1, ?)').run(publicPath);
  }
  res.json({ profile_photo: publicPath });
});

module.exports = router;
