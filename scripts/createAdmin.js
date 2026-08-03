// scripts/createAdmin.js
// ---------------------------------------------------------------
// Run this once to create Dr. Gopi's admin login (reads ADMIN_*
// values from .env). Safe to re-run: if the account already
// exists it updates the password instead of creating a duplicate.
//
// Usage:  npm run create-admin
// ---------------------------------------------------------------
require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('../config/db');

const name = process.env.ADMIN_NAME || 'Admin';
const email = process.env.ADMIN_EMAIL || '';
const username = process.env.ADMIN_USERNAME;
const password = process.env.ADMIN_PASSWORD;

if (!username || !password) {
  console.error('Please set ADMIN_USERNAME and ADMIN_PASSWORD in your .env file first.');
  process.exit(1);
}

if (password.length < 8) {
  console.error('ADMIN_PASSWORD should be at least 8 characters. Please choose a stronger password.');
  process.exit(1);
}

const passwordHash = bcrypt.hashSync(password, 12);
const existing = db.prepare('SELECT * FROM users WHERE username = ?').get(username);

if (existing) {
  db.prepare('UPDATE users SET name = ?, email = ?, password_hash = ? WHERE username = ?')
    .run(name, email, passwordHash, username);
  console.log(`\nAdmin account "${username}" already existed — password/details updated.\n`);
} else {
  db.prepare('INSERT INTO users (name, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)')
    .run(name, username, email, passwordHash, 'admin');
  console.log(`\nAdmin account "${username}" created successfully.\n`);
}

console.log('You can now log in at /admin with the username and password from your .env file.');
console.log('For security, consider removing ADMIN_PASSWORD from .env after your first login,');
console.log('and use the "Change password" option inside the admin dashboard instead.\n');
