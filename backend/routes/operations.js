const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');
const ah = require('../middleware/asyncHandler');
const v = require('../middleware/validate');
const { mortalityRatePct } = require('../utils/calculations');

const router = express.Router();
router.use(auth);

const PERIODS = ['daily', 'weekly', 'monthly'];

// ===================== EGG PRODUCTION =====================
function eggInput(b) {
  if (!v.isDate(b.production_date)) return 'A valid production date is required.';
  if (!v.isInt(b.eggs_collected) || v.num(b.eggs_collected) < 0) return 'Eggs collected must be a whole number of 0 or more.';
  const damaged = b.damaged_eggs === undefined || b.damaged_eggs === '' ? 0 : v.num(b.damaged_eggs);
  if (!Number.isInteger(damaged) || damaged < 0) return 'Damaged eggs must be a whole number of 0 or more.';
  if (damaged > v.num(b.eggs_collected)) return 'Damaged eggs cannot exceed eggs collected.';
  if (!v.text(b.notes, 255, { required: false })) return 'Notes are too long (max 255 characters).';
  return null;
}

router.get('/eggs', ah(async (req, res) => {
  const params = [req.user.id];
  const range = v.dateRange(req, 'production_date', params);
  const [rows] = await db.query(`SELECT * FROM egg_production WHERE user_id = ?${range} ORDER BY production_date DESC, id DESC`, params);
  res.json(rows);
}));

router.get('/eggs/report', ah(async (req, res) => {
  const period = PERIODS.includes(req.query.period) ? req.query.period : 'daily';
  const params = [req.user.id];
  const range = v.dateRange(req, 'production_date', params);
  const [rows] = await db.query(
    `SELECT ${v.periodExpr(period, 'production_date')} AS period, SUM(eggs_collected) AS total_eggs,
            SUM(damaged_eggs) AS damaged_eggs, COUNT(DISTINCT production_date) AS days,
            ROUND(SUM(eggs_collected) / COUNT(DISTINCT production_date)) AS avg_per_day,
            CASE WHEN MIN(COALESCE(is_sample, 0)) = 1 THEN 'Sample' WHEN MAX(COALESCE(is_sample, 0)) = 1 THEN 'Mixed' ELSE 'Live' END AS source,
            ${period === 'daily' ? "COALESCE(GROUP_CONCAT(NULLIF(TRIM(notes), '') ORDER BY id SEPARATOR '; '), '')" : "''"} AS notes
     FROM egg_production WHERE user_id = ?${range} GROUP BY period ORDER BY period ASC`, params);
  res.json({ period, rows: rows.map((r) => ({ ...r, total_eggs: Number(r.total_eggs), damaged_eggs: Number(r.damaged_eggs), avg_per_day: Number(r.avg_per_day) })) });
}));

router.post('/eggs', ah(async (req, res) => {
  const err = eggInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const [r] = await db.query(
    'INSERT INTO egg_production (user_id, production_date, eggs_collected, damaged_eggs, notes, is_sample) VALUES (?, ?, ?, ?, ?, 0)',
    [req.user.id, b.production_date, v.num(b.eggs_collected), v.num(b.damaged_eggs || 0), (b.notes || '').trim()]);
  res.status(201).json({ id: r.insertId, message: 'Egg record added.' });
}));

router.put('/eggs/:id', ah(async (req, res) => {
  const err = eggInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const [r] = await db.query(
    'UPDATE egg_production SET production_date=?, eggs_collected=?, damaged_eggs=?, notes=? WHERE id=? AND user_id=?',
    [b.production_date, v.num(b.eggs_collected), v.num(b.damaged_eggs || 0), (b.notes || '').trim(), req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Egg record');
  res.json({ message: 'Egg record updated.' });
}));

router.delete('/eggs/:id', ah(async (req, res) => {
  const [r] = await db.query('DELETE FROM egg_production WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Egg record');
  res.json({ message: 'Egg record deleted.' });
}));

// ===================== FEED CONSUMPTION =====================
function feedInput(b) {
  if (!v.isDate(b.consumption_date)) return 'A valid date is required.';
  if (!v.text(b.feed_type, 80)) return 'Feed type is required (max 80 characters).';
  if (!(v.num(b.quantity_kg) > 0)) return 'Quantity must be greater than 0.';
  if (!(v.num(b.unit_cost) >= 0)) return 'Cost per kg must be 0 or more.';
  return null;
}

// Deduct (sign=-1) or restore (sign=+1) stock from a linked feed inventory item
async function adjustFeedStock(conn, uid, inventoryId, kg, sign) {
  if (!inventoryId) return;
  const [rows] = await conn.query('SELECT quantity, category FROM inventory WHERE id = ? AND user_id = ? FOR UPDATE', [inventoryId, uid]);
  if (!rows.length) { const e = new Error('Inventory item not found.'); e.status = 400; throw e; }
  if (rows[0].category !== 'Feed') { const e = new Error('Linked inventory item must be in the Feed category.'); e.status = 400; throw e; }
  const next = Number(rows[0].quantity) + sign * kg;
  if (next < 0) { const e = new Error(`Not enough stock. Only ${rows[0].quantity} available in inventory.`); e.status = 400; throw e; }
  await conn.query('UPDATE inventory SET quantity = ? WHERE id = ?', [next, inventoryId]);
}
const invId = (b) => (b.inventory_id ? Number(b.inventory_id) : null);

router.get('/feed', ah(async (req, res) => {
  const params = [req.user.id];
  const range = v.dateRange(req, 'consumption_date', params);
  const [rows] = await db.query(`SELECT * FROM feed_consumption WHERE user_id = ?${range} ORDER BY consumption_date DESC, id DESC`, params);
  res.json(rows);
}));

router.get('/feed/summary', ah(async (req, res) => {
  const params = [req.user.id];
  const range = v.dateRange(req, 'consumption_date', params);
  const [byType] = await db.query(
    `SELECT feed_type, SUM(quantity_kg) AS total_kg, SUM(total_cost) AS total_cost,
            ROUND(SUM(total_cost) / SUM(quantity_kg), 2) AS avg_cost_per_kg, COUNT(*) AS records
     FROM feed_consumption WHERE user_id = ?${range} GROUP BY feed_type ORDER BY total_cost DESC`, params);
  const rows = byType.map((r) => ({ ...r, total_kg: Number(r.total_kg), total_cost: Number(r.total_cost), avg_cost_per_kg: Number(r.avg_cost_per_kg) }));
  res.json({
    byType: rows,
    totals: { total_kg: rows.reduce((s, r) => s + r.total_kg, 0), total_cost: Number(rows.reduce((s, r) => s + r.total_cost, 0).toFixed(2)) }
  });
}));

router.get('/feed/report', ah(async (req, res) => {
  const period = PERIODS.includes(req.query.period) ? req.query.period : 'daily';
  const params = [req.user.id];
  const range = v.dateRange(req, 'consumption_date', params);
  const [rows] = await db.query(
    `SELECT ${v.periodExpr(period, 'consumption_date')} AS period, SUM(quantity_kg) AS total_kg, SUM(total_cost) AS total_cost
     FROM feed_consumption WHERE user_id = ?${range} GROUP BY period ORDER BY period ASC`, params);
  res.json({ period, rows: rows.map((r) => ({ ...r, total_kg: Number(r.total_kg), total_cost: Number(r.total_cost) })) });
}));

router.post('/feed', ah(async (req, res) => {
  const err = feedInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  try {
    const id = await db.withTx(async (conn) => {
      await adjustFeedStock(conn, req.user.id, invId(b), v.num(b.quantity_kg), -1);
      const [r] = await conn.query(
        'INSERT INTO feed_consumption (user_id, inventory_id, consumption_date, feed_type, quantity_kg, unit_cost, is_sample) VALUES (?, ?, ?, ?, ?, ?, 0)',
        [req.user.id, invId(b), b.consumption_date, b.feed_type.trim(), v.num(b.quantity_kg), v.num(b.unit_cost)]);
      return r.insertId;
    });
    res.status(201).json({ id });
  } catch (e) { if (e.status) return v.bad(res, e.message); throw e; }
}));

router.put('/feed/:id', ah(async (req, res) => {
  const err = feedInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  try {
    const found = await db.withTx(async (conn) => {
      const [old] = await conn.query('SELECT * FROM feed_consumption WHERE id = ? AND user_id = ? FOR UPDATE', [req.params.id, req.user.id]);
      if (!old.length) return false;
      await adjustFeedStock(conn, req.user.id, old[0].inventory_id, Number(old[0].quantity_kg), +1);
      await adjustFeedStock(conn, req.user.id, invId(b), v.num(b.quantity_kg), -1);
      await conn.query(
        'UPDATE feed_consumption SET inventory_id=?, consumption_date=?, feed_type=?, quantity_kg=?, unit_cost=? WHERE id=? AND user_id=?',
        [invId(b), b.consumption_date, b.feed_type.trim(), v.num(b.quantity_kg), v.num(b.unit_cost), req.params.id, req.user.id]);
      return true;
    });
    if (!found) return v.notFound(res, 'Feed record');
    res.json({ message: 'Feed record updated.' });
  } catch (e) { if (e.status) return v.bad(res, e.message); throw e; }
}));

router.delete('/feed/:id', ah(async (req, res) => {
  const found = await db.withTx(async (conn) => {
    const [old] = await conn.query('SELECT * FROM feed_consumption WHERE id = ? AND user_id = ? FOR UPDATE', [req.params.id, req.user.id]);
    if (!old.length) return false;
    if (old[0].inventory_id) {
      await conn.query('UPDATE inventory SET quantity = quantity + ? WHERE id = ? AND user_id = ?', [Number(old[0].quantity_kg), old[0].inventory_id, req.user.id]);
    }
    await conn.query('DELETE FROM feed_consumption WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    return true;
  });
  if (!found) return v.notFound(res, 'Feed record');
  res.json({ message: 'Feed record deleted.' });
}));

// ===================== MORTALITY =====================
const CATEGORIES = ['Layer', 'Broiler', 'Chick', 'Breeder'];
function mortInput(b) {
  if (!v.isDate(b.mortality_date)) return 'A valid date is required.';
  if (!v.oneOf(b.bird_category, CATEGORIES)) return 'Choose a valid bird category.';
  if (!v.isInt(b.quantity) || v.num(b.quantity) < 1) return 'Quantity must be a whole number of 1 or more.';
  if (!v.text(b.cause_note, 255, { required: false })) return 'Note is too long (max 255 characters).';
  return null;
}

async function pickFlock(conn, uid, category) {
  const typed = category === 'Chick' ? '' : ' AND bird_type = ?';
  const params = category === 'Chick' ? [uid] : [uid, category];
  const [rows] = await conn.query(`SELECT id FROM poultry_flocks WHERE user_id = ? AND status = 'Active'${typed} ORDER BY hatch_date ASC, id ASC LIMIT 1`, params);
  return rows.length ? rows[0].id : null;
}
const adjustFlock = (conn, uid, flockId, delta) => flockId
  ? conn.query('UPDATE poultry_flocks SET current_count = GREATEST(0, current_count + ?) WHERE id = ? AND user_id = ?', [delta, flockId, uid])
  : null;

router.get('/mortality', ah(async (req, res) => {
  const params = [req.user.id];
  const range = v.dateRange(req, 'mortality_date', params);
  const [rows] = await db.query(`SELECT * FROM mortality_records WHERE user_id = ?${range} ORDER BY mortality_date DESC, id DESC`, params);
  res.json(rows);
}));

router.get('/mortality/report', ah(async (req, res) => {
  const period = PERIODS.includes(req.query.period) ? req.query.period : 'daily';
  const params = [req.user.id];
  const range = v.dateRange(req, 'mortality_date', params);
  const [rows] = await db.query(
    `SELECT ${v.periodExpr(period, 'mortality_date')} AS period, SUM(quantity) AS total_deaths, COUNT(*) AS records
     FROM mortality_records WHERE user_id = ?${range} GROUP BY period ORDER BY period ASC`, params);
  const [byCategory] = await db.query(
    `SELECT bird_category, SUM(quantity) AS total_deaths FROM mortality_records WHERE user_id = ?${range} GROUP BY bird_category`, params);
  const [[birds]] = await db.query("SELECT COALESCE(SUM(current_count),0) AS n FROM poultry_flocks WHERE user_id = ? AND status = 'Active'", [req.user.id]);
  const total = rows.reduce((s, r) => s + Number(r.total_deaths), 0);
  res.json({
    period,
    rows: rows.map((r) => ({ ...r, total_deaths: Number(r.total_deaths) })),
    byCategory: byCategory.map((r) => ({ ...r, total_deaths: Number(r.total_deaths) })),
    summary: { total_deaths: total, active_birds: Number(birds.n),mortality_rate_pct: mortalityRatePct(total, Number(birds.n))}
  });
}));

router.post('/mortality', ah(async (req, res) => {
  const err = mortInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const id = await db.withTx(async (conn) => {
    const flockId = await pickFlock(conn, req.user.id, b.bird_category);
    const [r] = await conn.query(
      'INSERT INTO mortality_records (user_id, flock_id, mortality_date, bird_category, quantity, cause_note, is_sample) VALUES (?, ?, ?, ?, ?, ?, 0)',
      [req.user.id, flockId, b.mortality_date, b.bird_category, v.num(b.quantity), (b.cause_note || '').trim()]);
    await adjustFlock(conn, req.user.id, flockId, -v.num(b.quantity));
    return r.insertId;
  });
  res.status(201).json({ id });
}));

router.put('/mortality/:id', ah(async (req, res) => {
  const err = mortInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const found = await db.withTx(async (conn) => {
    const [old] = await conn.query('SELECT * FROM mortality_records WHERE id = ? AND user_id = ? FOR UPDATE', [req.params.id, req.user.id]);
    if (!old.length) return false;
    await adjustFlock(conn, req.user.id, old[0].flock_id, +Number(old[0].quantity));
    const flockId = await pickFlock(conn, req.user.id, b.bird_category);
    await conn.query(
      'UPDATE mortality_records SET flock_id=?, mortality_date=?, bird_category=?, quantity=?, cause_note=? WHERE id=? AND user_id=?',
      [flockId, b.mortality_date, b.bird_category, v.num(b.quantity), (b.cause_note || '').trim(), req.params.id, req.user.id]);
    await adjustFlock(conn, req.user.id, flockId, -v.num(b.quantity));
    return true;
  });
  if (!found) return v.notFound(res, 'Mortality record');
  res.json({ message: 'Mortality record updated.' });
}));

router.delete('/mortality/:id', ah(async (req, res) => {
  const found = await db.withTx(async (conn) => {
    const [old] = await conn.query('SELECT * FROM mortality_records WHERE id = ? AND user_id = ? FOR UPDATE', [req.params.id, req.user.id]);
    if (!old.length) return false;
    await adjustFlock(conn, req.user.id, old[0].flock_id, +Number(old[0].quantity));
    await conn.query('DELETE FROM mortality_records WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    return true;
  });
  if (!found) return v.notFound(res, 'Mortality record');
  res.json({ message: 'Mortality record deleted.' });
}));

// ===================== FLOCK (BIRD) RECORDS =====================
function flockInput(b) {
  if (!v.text(b.batch_name, 80)) return 'Batch name is required (max 80 characters).';
  if (!v.oneOf(b.bird_type, ['Layer', 'Broiler', 'Breeder'])) return 'Choose a valid bird type.';
  if (!v.isInt(b.initial_count) || v.num(b.initial_count) < 0) return 'Initial count must be a whole number of 0 or more.';
  if (b.current_count !== undefined && b.current_count !== '' && (!v.isInt(b.current_count) || v.num(b.current_count) < 0)) return 'Current count must be a whole number of 0 or more.';
  if (!v.isDate(b.hatch_date)) return 'A valid hatch date is required.';
  if (!v.oneOf(b.status || 'Active', ['Active', 'Sold', 'Closed'])) return 'Choose a valid status.';
  return null;
}

router.get('/flocks', ah(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM poultry_flocks WHERE user_id = ? ORDER BY status ASC, hatch_date DESC', [req.user.id]);
  res.json(rows);
}));

router.post('/flocks', ah(async (req, res) => {
  const err = flockInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const current = b.current_count === undefined || b.current_count === '' ? v.num(b.initial_count) : v.num(b.current_count);
  const [r] = await db.query(
    'INSERT INTO poultry_flocks (user_id, batch_name, bird_type, initial_count, current_count, hatch_date, status) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [req.user.id, b.batch_name.trim(), b.bird_type, v.num(b.initial_count), current, b.hatch_date, b.status || 'Active']);
  res.status(201).json({ id: r.insertId });
}));

router.put('/flocks/:id', ah(async (req, res) => {
  const err = flockInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const current = b.current_count === undefined || b.current_count === '' ? v.num(b.initial_count) : v.num(b.current_count);
  const [r] = await db.query(
    'UPDATE poultry_flocks SET batch_name=?, bird_type=?, initial_count=?, current_count=?, hatch_date=?, status=? WHERE id=? AND user_id=?',
    [b.batch_name.trim(), b.bird_type, v.num(b.initial_count), current, b.hatch_date, b.status || 'Active', req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Flock');
  res.json({ message: 'Flock updated.' });
}));

router.delete('/flocks/:id', ah(async (req, res) => {
  const [r] = await db.query('DELETE FROM poultry_flocks WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Flock');
  res.json({ message: 'Flock deleted.' });
}));

module.exports = router;
