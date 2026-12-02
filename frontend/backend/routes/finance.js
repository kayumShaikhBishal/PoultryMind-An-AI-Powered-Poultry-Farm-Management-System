const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');
const ah = require('../middleware/asyncHandler');
const v = require('../middleware/validate');

const router = express.Router();
router.use(auth);

const EXP_CATS = ['Feed', 'Medicine', 'Labor', 'Electricity', 'Equipment', 'Other'];
const REV_SRC = ['Egg Sales', 'Bird Sales', 'Manure/Byproduct', 'Other'];

function expInput(b) {
  if (!v.isDate(b.expense_date)) return 'A valid date is required.';
  if (!v.oneOf(b.category, EXP_CATS)) return 'Choose a valid expense category.';
  if (!v.text(b.description, 255)) return 'Description is required (max 255 characters).';
  if (!(v.num(b.amount) >= 0)) return 'Amount must be 0 or more.';
  return null;
}
function revInput(b) {
  if (!v.isDate(b.sale_date)) return 'A valid date is required.';
  if (!v.oneOf(b.source, REV_SRC)) return 'Choose a valid revenue source.';
  if (!v.text(b.quantity_desc, 100, { required: false })) return 'Details are too long (max 100 characters).';
  if (!(v.num(b.amount) >= 0)) return 'Amount must be 0 or more.';
  return null;
}
const n2 = (x) => Number(Number(x).toFixed(2));

// Totals are calculated from `expenses` and `revenue` only. Inventory purchases create an expense
// (once), and feed-consumption cost is informational, so nothing is double-counted.
router.get('/', ah(async (req, res) => {
  const uid = req.user.id;
  const pe = [uid]; const re = v.dateRange(req, 'expense_date', pe);
  const pr = [uid]; const rr = v.dateRange(req, 'sale_date', pr);
  const [expenses] = await db.query(`SELECT * FROM expenses WHERE user_id = ?${re} ORDER BY expense_date DESC, id DESC`, pe);
  const [revenue] = await db.query(`SELECT * FROM revenue WHERE user_id = ?${rr} ORDER BY sale_date DESC, id DESC`, pr);
  const byCategory = Object.values(expenses.reduce((m, e) => { (m[e.category] ||= { category: e.category, total: 0 }).total += Number(e.amount); return m; }, {}));
  const bySource = Object.values(revenue.reduce((m, e) => { (m[e.source] ||= { source: e.source, total: 0 }).total += Number(e.amount); return m; }, {}));
  const totalExp = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const totalRev = revenue.reduce((s, e) => s + Number(e.amount), 0);
  res.json({
    expenses, revenue,
    byCategory: byCategory.map((c) => ({ ...c, total: n2(c.total) })),
    bySource: bySource.map((c) => ({ ...c, total: n2(c.total) })),
    totals: { expenses: n2(totalExp), revenue: n2(totalRev), profit: n2(totalRev - totalExp) }
  });
}));

router.get('/report', ah(async (req, res) => {
  const period = req.query.period === 'yearly' ? 'yearly' : 'monthly';
  const pe = [req.user.id]; const re = v.dateRange(req, 'expense_date', pe);
  const pr = [req.user.id]; const rr = v.dateRange(req, 'sale_date', pr);
  const [e] = await db.query(`SELECT ${v.periodExpr(period, 'expense_date')} AS period, SUM(amount) AS total FROM expenses WHERE user_id = ?${re} GROUP BY period`, pe);
  const [r] = await db.query(`SELECT ${v.periodExpr(period, 'sale_date')} AS period, SUM(amount) AS total FROM revenue WHERE user_id = ?${rr} GROUP BY period`, pr);
  const map = {};
  e.forEach((x) => { (map[x.period] ||= { period: x.period, expenses: 0, revenue: 0 }).expenses = Number(x.total); });
  r.forEach((x) => { (map[x.period] ||= { period: x.period, expenses: 0, revenue: 0 }).revenue = Number(x.total); });
  const rows = Object.values(map).sort((a, b) => a.period.localeCompare(b.period)).map((x) => ({
    ...x, expenses: n2(x.expenses), revenue: n2(x.revenue), profit: n2(x.revenue - x.expenses),
    margin_pct: x.revenue > 0 ? n2(((x.revenue - x.expenses) / x.revenue) * 100) : null
  }));
  res.json({ period, rows });
}));

router.get('/expenses', ah(async (req, res) => {
  const params = [req.user.id];
  const range = v.dateRange(req, 'expense_date', params);
  const [rows] = await db.query(`SELECT * FROM expenses WHERE user_id = ?${range} ORDER BY expense_date DESC, id DESC`, params);
  res.json(rows);
}));
router.get('/revenue', ah(async (req, res) => {
  const params = [req.user.id];
  const range = v.dateRange(req, 'sale_date', params);
  const [rows] = await db.query(`SELECT * FROM revenue WHERE user_id = ?${range} ORDER BY sale_date DESC, id DESC`, params);
  res.json(rows);
}));

router.post('/expenses', ah(async (req, res) => {
  const err = expInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const [r] = await db.query('INSERT INTO expenses (user_id, expense_date, category, description, amount, is_sample) VALUES (?, ?, ?, ?, ?, 0)',
    [req.user.id, b.expense_date, b.category, b.description.trim(), v.num(b.amount)]);
  res.status(201).json({ id: r.insertId });
}));
router.put('/expenses/:id', ah(async (req, res) => {
  const err = expInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const [r] = await db.query('UPDATE expenses SET expense_date=?, category=?, description=?, amount=? WHERE id=? AND user_id=?',
    [b.expense_date, b.category, b.description.trim(), v.num(b.amount), req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Expense');
  res.json({ message: 'Expense updated.' });
}));
router.delete('/expenses/:id', ah(async (req, res) => {
  const [r] = await db.query('DELETE FROM expenses WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Expense');
  res.json({ message: 'Expense deleted.' });
}));

router.post('/revenue', ah(async (req, res) => {
  const err = revInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const [r] = await db.query('INSERT INTO revenue (user_id, sale_date, source, quantity_desc, amount, is_sample) VALUES (?, ?, ?, ?, ?, 0)',
    [req.user.id, b.sale_date, b.source, (b.quantity_desc || '').trim(), v.num(b.amount)]);
  res.status(201).json({ id: r.insertId });
}));
router.put('/revenue/:id', ah(async (req, res) => {
  const err = revInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const [r] = await db.query('UPDATE revenue SET sale_date=?, source=?, quantity_desc=?, amount=? WHERE id=? AND user_id=?',
    [b.sale_date, b.source, (b.quantity_desc || '').trim(), v.num(b.amount), req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Revenue entry');
  res.json({ message: 'Revenue entry updated.' });
}));
router.delete('/revenue/:id', ah(async (req, res) => {
  const [r] = await db.query('DELETE FROM revenue WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Revenue entry');
  res.json({ message: 'Revenue entry deleted.' });
}));

module.exports = router;
