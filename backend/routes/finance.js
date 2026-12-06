const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  const uid = req.user.id;
  const [expenses] = await db.query('SELECT * FROM expenses WHERE user_id = ? ORDER BY expense_date DESC', [uid]);
  const [revenue] = await db.query('SELECT * FROM revenue WHERE user_id = ? ORDER BY sale_date DESC', [uid]);
  const [byCategory] = await db.query(
    'SELECT category, SUM(amount) AS total FROM expenses WHERE user_id = ? GROUP BY category',
    [uid]
  );
  res.json({ expenses, revenue, byCategory });
});

router.post('/expenses', auth, async (req, res) => {
  const { expense_date, category, description, amount } = req.body;
  const [result] = await db.query(
    'INSERT INTO expenses (user_id, expense_date, category, description, amount, is_sample) VALUES (?, ?, ?, ?, ?, 0)',
    [req.user.id, expense_date, category, description, Number(amount)]
  );
  res.status(201).json({ id: result.insertId });
});

router.post('/revenue', auth, async (req, res) => {
  const { sale_date, source, quantity_desc, amount } = req.body;
  const [result] = await db.query(
    'INSERT INTO revenue (user_id, sale_date, source, quantity_desc, amount, is_sample) VALUES (?, ?, ?, ?, ?, 0)',
    [req.user.id, sale_date, source, quantity_desc, Number(amount)]
  );
  res.status(201).json({ id: result.insertId });
});

module.exports = router;