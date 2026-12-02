const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');
const ah = require('../middleware/asyncHandler');
const v = require('../middleware/validate');

const router = express.Router();
router.use(auth);

const CATS = ['Feed', 'Medicine', 'Vaccine', 'Supplies'];
const EXPENSE_CATEGORY = { Feed: 'Feed', Medicine: 'Medicine', Vaccine: 'Medicine', Supplies: 'Other' };

function itemInput(b) {
  if (!v.text(b.item_name, 100)) return 'Item name is required (max 100 characters).';
  if (!v.oneOf(b.category, CATS)) return 'Choose a valid category.';
  if (!(v.num(b.quantity) >= 0)) return 'Stock quantity must be 0 or more.';
  if (!v.text(b.unit, 20)) return 'Unit is required (max 20 characters).';
  if (b.reorder_threshold !== undefined && b.reorder_threshold !== '' && !(v.num(b.reorder_threshold) >= 0)) return 'Low-stock threshold must be 0 or more.';
  return null;
}

// Records a purchase and (optionally) the matching expense. Spending is counted once, in `expenses`.
async function recordPurchase(conn, uid, item, qty, totalPrice, date, recordExpense) {
  let expenseId = null;
  if (recordExpense && totalPrice > 0) {
    const [e] = await conn.query(
      'INSERT INTO expenses (user_id, expense_date, category, description, amount, is_sample) VALUES (?, ?, ?, ?, ?, 0)',
      [uid, date, EXPENSE_CATEGORY[item.category], `Inventory purchase: ${item.item_name} (${qty} ${item.unit})`, totalPrice]);
    expenseId = e.insertId;
  }
  await conn.query(
    'INSERT INTO inventory_purchases (user_id, inventory_id, purchase_date, quantity, unit_price, expense_id) VALUES (?, ?, ?, ?, ?, ?)',
    [uid, item.id, date, qty, Number((totalPrice / qty).toFixed(2)), expenseId]);
  return expenseId;
}

router.get('/', ah(async (req, res) => {
  const [rows] = await db.query(
    'SELECT *, (quantity <= reorder_threshold) AS is_low_stock FROM inventory WHERE user_id = ? ORDER BY is_low_stock DESC, item_name ASC', [req.user.id]);
  res.json(rows.map((r) => ({ ...r, is_low_stock: Boolean(r.is_low_stock) })));
}));

router.get('/purchases', ah(async (req, res) => {
  const params = [req.user.id];
  const range = v.dateRange(req, 'p.purchase_date', params);
  const [rows] = await db.query(
    `SELECT p.*, i.item_name, i.unit, i.category FROM inventory_purchases p
     JOIN inventory i ON i.id = p.inventory_id WHERE p.user_id = ?${range} ORDER BY p.purchase_date DESC, p.id DESC`, params);
  res.json(rows);
}));

router.post('/', ah(async (req, res) => {
  const err = itemInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const price = b.purchase_price === undefined || b.purchase_price === '' ? 0 : v.num(b.purchase_price);
  if (!(price >= 0)) return v.bad(res, 'Purchase price must be 0 or more.');
  const date = v.isDate(b.purchase_date) ? b.purchase_date : new Date().toISOString().slice(0, 10);
  const recordExpense = b.record_expense !== false && b.record_expense !== 'false';
  const out = await db.withTx(async (conn) => {
    const [r] = await conn.query(
      'INSERT INTO inventory (user_id, item_name, category, quantity, unit, reorder_threshold, purchase_price, purchase_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [req.user.id, b.item_name.trim(), b.category, v.num(b.quantity), b.unit.trim(), v.num(b.reorder_threshold || 10), price, date]);
    const item = { id: r.insertId, item_name: b.item_name.trim(), category: b.category, unit: b.unit.trim() };
    let expenseId = null;
    if (v.num(b.quantity) > 0) expenseId = await recordPurchase(conn, req.user.id, item, v.num(b.quantity), price, date, recordExpense);
    return { id: r.insertId, expense_id: expenseId };
  });
  res.status(201).json(out);
}));

router.put('/:id', ah(async (req, res) => {
  const err = itemInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const [r] = await db.query(
    'UPDATE inventory SET item_name=?, category=?, quantity=?, unit=?, reorder_threshold=? WHERE id=? AND user_id=?',
    [b.item_name.trim(), b.category, v.num(b.quantity), b.unit.trim(), v.num(b.reorder_threshold || 10), req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Inventory item');
  res.json({ message: 'Inventory item updated.' });
}));

router.post('/:id/restock', ah(async (req, res) => {
  const b = req.body;
  if (!(v.num(b.quantity) > 0)) return v.bad(res, 'Restock quantity must be greater than 0.');
  const price = b.total_price === undefined || b.total_price === '' ? 0 : v.num(b.total_price);
  if (!(price >= 0)) return v.bad(res, 'Total price must be 0 or more.');
  const date = v.isDate(b.purchase_date) ? b.purchase_date : new Date().toISOString().slice(0, 10);
  const recordExpense = b.record_expense !== false && b.record_expense !== 'false';
  const out = await db.withTx(async (conn) => {
    const [rows] = await conn.query('SELECT * FROM inventory WHERE id = ? AND user_id = ? FOR UPDATE', [req.params.id, req.user.id]);
    if (!rows.length) return null;
    const qty = v.num(b.quantity);
    await conn.query('UPDATE inventory SET quantity = quantity + ?, purchase_price = ?, purchase_date = ? WHERE id = ?', [qty, price, date, rows[0].id]);
    const expenseId = await recordPurchase(conn, req.user.id, rows[0], qty, price, date, recordExpense);
    return { new_quantity: Number(rows[0].quantity) + qty, expense_id: expenseId };
  });
  if (!out) return v.notFound(res, 'Inventory item');
  res.json(out);
}));

router.delete('/:id', ah(async (req, res) => {
  const [r] = await db.query('DELETE FROM inventory WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Inventory item');
  res.json({ message: 'Inventory item deleted.' });
}));

module.exports = router;
