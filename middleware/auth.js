// middleware/auth.js
// ---------------------------------------------------------------
// Protects every write (create/update/delete) route so that only
// Dr. Gopi, logged in with his admin credentials, can change data.
// The public GET routes never use this middleware.
// ---------------------------------------------------------------
const jwt = require('jsonwebtoken');

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json({ error: 'Please log in to make changes.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Your session has expired. Please log in again.' });
  }
}

module.exports = { requireAuth };
