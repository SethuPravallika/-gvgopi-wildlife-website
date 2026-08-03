// scripts/resetPublicationOrder.js
// ---------------------------------------------------------------
// If the ↑ / ↓ reorder buttons in the Publications admin panel were
// ever used, each publication now has its own explicit sort_order,
// which takes priority over the default newest-to-oldest sorting.
// Run this once to clear that and go back to plain newest → oldest
// by year. Safe to run any time — it only resets ordering, nothing else.
//
// Usage:  node scripts/resetPublicationOrder.js
// ---------------------------------------------------------------
require('dotenv').config();
const db = require('../config/db');

const info = db.prepare('UPDATE publications SET sort_order = 0').run();
console.log(`\nReset sort_order for ${info.changes} publication(s).`);
console.log('The public site will now show them newest → oldest by year again.\n');
