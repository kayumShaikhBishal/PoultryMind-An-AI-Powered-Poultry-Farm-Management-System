const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');
const JWT_SECRET = require('../config/secret');
const auth = require('../middleware/auth');
const ah = require('../middleware/asyncHandler');
const v = require('../middleware/validate');

const router = express.Router();
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const publicUser = (u) => ({ id: u.id, full_name: u.full_name, email: u.email, farm_name: u.farm_name });
const sign = (u) => jwt.sign(publicUser(u), JWT_SECRET, { expiresIn: '24h' });

router.post('/register', ah(async (req, res) => {
  const { full_name, password, farm_name } = req.body;
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!v.text(full_name, 100)) return v.bad(res, 'Full name is required (max 100 characters).');
  if (!v.text(farm_name, 120)) return v.bad(res, 'Farm name is required (max 120 characters).');
  if (!EMAIL_RE.test(email) || email.length > 120) return v.bad(res, 'Enter a valid email address.');
  if (typeof password !== 'string' || password.length < 6) return v.bad(res, 'Password must be at least 6 characters.');
  if (password.length > 72) return v.bad(res, 'Password must be 72 characters or fewer.');

  const [existing] = await db.query('SELECT id FROM users WHERE email = ?', [email]);
  if (existing.length) return res.status(409).json({ message: 'Email already registered.' });

  const hash = await bcrypt.hash(password, 10);
  const [r] = await db.query('INSERT INTO users (full_name, email, password_hash, farm_name) VALUES (?, ?, ?, ?)',
    [full_name.trim(), email, hash, farm_name.trim()]);
  const user = { id: r.insertId, full_name: full_name.trim(), email, farm_name: farm_name.trim() };
  res.status(201).json({ token: sign(user), user });
}));

router.post('/login', ah(async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase();
  const { password } = req.body;
  if (!email || typeof password !== 'string' || !password) return v.bad(res, 'Email and password required.');
  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  const ok = rows.length > 0 && (await bcrypt.compare(password, rows[0].password_hash));
  if (!ok) return res.status(401).json({ message: 'Invalid credentials.' });
  res.json({ token: sign(rows[0]), user: publicUser(rows[0]) });
}));

// Tokens are stateless; logout is performed by the client discarding its token.
router.post('/logout', auth, (req, res) => res.json({ message: 'Logged out.' }));

router.get('/me', auth, ah(async (req, res) => {
  const [rows] = await db.query('SELECT id, full_name, email, farm_name, role, created_at FROM users WHERE id = ?', [req.user.id]);
  if (!rows.length) return res.status(401).json({ message: 'Account no longer exists.' });
  res.json({ user: rows[0] });
}));

router.put('/profile', auth, ah(async (req, res) => {
  const { full_name, farm_name } = req.body;
  if (!v.text(full_name, 100)) return v.bad(res, 'Full name is required (max 100 characters).');
  if (!v.text(farm_name, 120)) return v.bad(res, 'Farm name is required (max 120 characters).');
  await db.query('UPDATE users SET full_name = ?, farm_name = ? WHERE id = ?', [full_name.trim(), farm_name.trim(), req.user.id]);
  const user = { id: req.user.id, email: req.user.email, full_name: full_name.trim(), farm_name: farm_name.trim() };
  res.json({ token: sign(user), user });
}));

router.put('/password', auth, ah(async (req, res) => {
  const { current_password, new_password } = req.body;
  if (typeof new_password !== 'string' || new_password.length < 6 || new_password.length > 72) return v.bad(res, 'New password must be 6 to 72 characters.');
  const [rows] = await db.query('SELECT password_hash FROM users WHERE id = ?', [req.user.id]);
  if (!rows.length || !(await bcrypt.compare(String(current_password || ''), rows[0].password_hash))) {
    return res.status(401).json({ message: 'Current password is incorrect.' });
  }
  await db.query('UPDATE users SET password_hash = ? WHERE id = ?', [await bcrypt.hash(new_password, 10), req.user.id]);
  res.json({ message: 'Password updated.' });
}));

module.exports = router;
