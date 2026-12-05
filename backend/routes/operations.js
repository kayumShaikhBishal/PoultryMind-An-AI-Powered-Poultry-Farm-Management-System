const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

// --- EGG PRODUCTION CRUD ---
router.get('/eggs', auth, async (req, res) => {
  const [rows] = await db.query(
    'SELECT * FROM egg_production WHERE user_id = ? ORDER BY production_date DESC',
    [req.user.id]
  );
  res.json(rows);
});

router.post('/eggs', auth, async (req, res) => {
  const { production_date, eggs_collected, damaged_eggs = 0, notes = '' } = req.body;
  if (!production_date || eggs_collected === undefined || Number(eggs_collected) < 0) {
    return res.status(400).json({ message: 'Valid production date and egg count required.' });
  }
  const [result] = await db.query(
    'INSERT INTO egg_production (user_id, production_date, eggs_collected, damaged_eggs, notes, is_sample) VALUES (?, ?, ?, ?, ?, 0)',
    [req.user.id, production_date, Number(eggs_collected), Number(damaged_eggs), notes]
  );
  res.status(201).json({ id: result.insertId, message: 'Egg record added.' });
});

router.put('/eggs/:id', auth, async (req, res) => {
  const { production_date, eggs_collected, damaged_eggs, notes } = req.body;
  await db.query(
    'UPDATE egg_production SET production_date=?, eggs_collected=?, damaged_eggs=?, notes=? WHERE id=? AND user_id=?',
    [production_date, Number(eggs_collected), Number(damaged_eggs || 0), notes || '', req.params.id, req.user.id]
  );
  res.json({ message: 'Egg record updated.' });
});

router.delete('/eggs/:id', auth, async (req, res) => {
  await db.query('DELETE FROM egg_production WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  res.json({ message: 'Egg record deleted.' });
});

// --- FEED CONSUMPTION ---
router.get('/feed', auth, async (req, res) => {
  const [rows] = await db.query(
    'SELECT * FROM feed_consumption WHERE user_id = ? ORDER BY consumption_date DESC',
    [req.user.id]
  );
  res.json(rows);
});

router.post('/feed', auth, async (req, res) => {
  const { consumption_date, feed_type, quantity_kg, unit_cost } = req.body;
  if (!consumption_date || !feed_type || Number(quantity_kg) <= 0) {
    return res.status(400).json({ message: 'Valid feed details required.' });
  }
  const [result] = await db.query(
    'INSERT INTO feed_consumption (user_id, consumption_date, feed_type, quantity_kg, unit_cost, is_sample) VALUES (?, ?, ?, ?, ?, 0)',
    [req.user.id, consumption_date, feed_type, Number(quantity_kg), Number(unit_cost || 0)]
  );
  res.status(201).json({ id: result.insertId });
});

// --- MORTALITY MANAGEMENT ---
router.get('/mortality', auth, async (req, res) => {
  const [rows] = await db.query(
    'SELECT * FROM mortality_records WHERE user_id = ? ORDER BY mortality_date DESC',
    [req.user.id]
  );
  res.json(rows);
});

router.post('/mortality', auth, async (req, res) => {
  const { mortality_date, bird_category, quantity, cause_note = '' } = req.body;
  if (!mortality_date || !bird_category || Number(quantity) <= 0) {
    return res.status(400).json({ message: 'Valid mortality details required.' });
  }
  const [result] = await db.query(
    'INSERT INTO mortality_records (user_id, mortality_date, bird_category, quantity, cause_note, is_sample) VALUES (?, ?, ?, ?, ?, 0)',
    [req.user.id, mortality_date, bird_category, Number(quantity), cause_note]
  );
  // Deduct from active flock count automatically
  await db.query(
    'UPDATE poultry_flocks SET current_count = GREATEST(0, current_count - ?) WHERE user_id = ? AND status = "Active" LIMIT 1',
    [Number(quantity), req.user.id]
  );
  res.status(201).json({ id: result.insertId });
});

// --- INVENTORY MANAGEMENT ---
router.get('/inventory', auth, async (req, res) => {
  const [rows] = await db.query(
    'SELECT *, (quantity <= reorder_threshold) AS is_low_stock FROM inventory WHERE user_id = ? ORDER BY is_low_stock DESC, item_name ASC',
    [req.user.id]
  );
  res.json(rows);
});

router.post('/inventory', auth, async (req, res) => {
  const { item_name, category, quantity, unit, reorder_threshold, purchase_price, purchase_date } = req.body;
  const [result] = await db.query(
    'INSERT INTO inventory (user_id, item_name, category, quantity, unit, reorder_threshold, purchase_price, purchase_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [req.user.id, item_name, category, Number(quantity), unit, Number(reorder_threshold || 10), Number(purchase_price), purchase_date]
  );
  res.status(201).json({ id: result.insertId });
});

router.put('/inventory/:id', auth, async (req, res) => {
  const { quantity } = req.body;
  await db.query('UPDATE inventory SET quantity = ? WHERE id = ? AND user_id = ?', [Number(quantity), req.params.id, req.user.id]);
  res.json({ message: 'Stock updated.' });
});

module.exports = router;