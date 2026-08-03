// config/db.js
// ---------------------------------------------------------------
// Sets up a local SQLite database (file-based, zero external server
// required) and creates every table the website needs the first
// time the server runs. SQLite handles large text/blob metadata
// comfortably; the actual large media files themselves are stored
// on disk under /uploads and only their file paths are saved here.
// ---------------------------------------------------------------
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');

const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const db = new Database(path.join(dataDir, 'gopi_site.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  email TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- General "About / Home" profile content, editable from the admin panel.
-- Kept as a single row (id = 1) that the admin updates in place.
CREATE TABLE IF NOT EXISTS profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  full_name TEXT,
  designation TEXT,
  institute TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  bio TEXT,
  research_interests TEXT,     -- JSON array (string)
  education TEXT,              -- JSON array of {degree, institution}
  positions TEXT,              -- JSON array of {title, period}
  memberships TEXT,            -- JSON array of strings
  social_links TEXT,           -- JSON array of {platform, url}
  affiliations TEXT,           -- JSON array of {label, url}
  profile_photo TEXT,
  hero_tagline TEXT,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS publications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  authors TEXT NOT NULL,
  title TEXT NOT NULL,
  journal TEXT,
  year INTEGER,
  volume_info TEXT,
  doi_url TEXT,
  pdf_file TEXT,               -- optional locally-uploaded PDF path
  featured INTEGER DEFAULT 0,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS awards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  awarding_body TEXT,
  year INTEGER,
  description TEXT,
  image TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS achievements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  year INTEGER,
  description TEXT,
  image TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Conferences, seminars, teaching engagements, field trips, workshops...
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  event_type TEXT NOT NULL DEFAULT 'conference', -- conference | seminar | teaching | workshop | fieldwork | other
  status TEXT NOT NULL DEFAULT 'past',            -- upcoming | ongoing | past
  location TEXT,
  description TEXT,
  event_date TEXT,             -- start date (YYYY-MM-DD)
  end_date TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Photos & videos attached to an event, shown in the scrolling
-- "Contributions" gallery on the public site.
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  event_id INTEGER REFERENCES events(id) ON DELETE CASCADE,
  media_type TEXT NOT NULL,     -- photo | video
  file_path TEXT NOT NULL,
  caption TEXT,
  sort_order INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT,
  message TEXT NOT NULL,
  is_read INTEGER DEFAULT 0,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
`);

// Lightweight migration: adds columns that didn't exist in earlier versions of this app.
// Safe to run every time the server starts — SQLite errors if the column is already there, which we ignore.
try { db.exec('ALTER TABLE profile ADD COLUMN social_links TEXT'); } catch (err) { /* column already exists */ }
try { db.exec('ALTER TABLE profile ADD COLUMN affiliations TEXT'); } catch (err) { /* column already exists */ }

module.exports = db;
