const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');
const ah = require('../middleware/asyncHandler');
const v = require('../middleware/validate');

const router = express.Router();
router.use(auth);

function planInput(b) {
  if (!v.text(b.plan_name, 100)) return 'Plan name is required (max 100 characters).';
  if (!v.text(b.feed_type, 80)) return 'Feed type is required (max 80 characters).';
  if (!(v.num(b.price_per_kg) >= 0)) return 'Price per kg must be 0 or more.';
  if (!(v.num(b.daily_kg_per_100_birds) > 0)) return 'Daily feed per 100 birds must be greater than 0.';
  if (!v.text(b.notes, 255, { required: false })) return 'Notes are too long (max 255 characters).';
  return null;
}

router.get('/', ah(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM feed_plans WHERE user_id = ? ORDER BY id ASC', [req.user.id]);
  res.json(rows);
}));

router.post('/', ah(async (req, res) => {
  const err = planInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const [r] = await db.query('INSERT INTO feed_plans (user_id, plan_name, feed_type, price_per_kg, daily_kg_per_100_birds, notes) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user.id, b.plan_name.trim(), b.feed_type.trim(), v.num(b.price_per_kg), v.num(b.daily_kg_per_100_birds), (b.notes || '').trim()]);
  res.status(201).json({ id: r.insertId });
}));

router.put('/:id', ah(async (req, res) => {
  const err = planInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const [r] = await db.query('UPDATE feed_plans SET plan_name=?, feed_type=?, price_per_kg=?, daily_kg_per_100_birds=?, notes=? WHERE id=? AND user_id=?',
    [b.plan_name.trim(), b.feed_type.trim(), v.num(b.price_per_kg), v.num(b.daily_kg_per_100_birds), (b.notes || '').trim(), req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Feed plan');
  res.json({ message: 'Feed plan updated.' });
}));

router.delete('/:id', ah(async (req, res) => {
  const [r] = await db.query('DELETE FROM feed_plans WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Feed plan');
  res.json({ message: 'Feed plan deleted.' });
}));

module.exports = router;
