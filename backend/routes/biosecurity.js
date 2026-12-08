const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');
const ah = require('../middleware/asyncHandler');
const v = require('../middleware/validate');

const router = express.Router();
router.use(auth);

const CATS = ['Cleaning', 'Disinfection', 'Entry Protocol', 'Vaccination Check'];
const REPEATS = ['None', 'Daily', 'Weekly', 'Monthly'];

function addInterval(dateStr, freq, i) {
  const d = new Date(`${dateStr}T00:00:00Z`);
  if (freq === 'Daily') d.setUTCDate(d.getUTCDate() + i);
  else if (freq === 'Weekly') d.setUTCDate(d.getUTCDate() + 7 * i);
  else if (freq === 'Monthly') d.setUTCMonth(d.getUTCMonth() + i);
  return d.toISOString().slice(0, 10);
}

function taskInput(b) {
  if (!v.text(b.task_title, 150)) return 'Task description is required (max 150 characters).';
  if (!v.oneOf(b.category, CATS)) return 'Choose a valid category.';
  if (!v.isDate(b.due_date)) return 'A valid due date is required.';
  return null;
}
function visitorInput(b) {
  if (!v.isDate(b.visit_date)) return 'A valid visit date is required.';
  if (!v.text(b.visitor_name, 100)) return 'Visitor name is required (max 100 characters).';
  if (!v.text(b.purpose, 150)) return 'Purpose is required (max 150 characters).';
  if (!v.text(b.vehicle_plate, 40, { required: false })) return 'Vehicle plate is too long (max 40 characters).';
  return null;
}

router.get('/', ah(async (req, res) => {
  const uid = req.user.id;
  // Pending tasks whose due date has passed are marked Missed
  await db.query("UPDATE biosecurity_tasks SET status = 'Missed' WHERE user_id = ? AND status = 'Pending' AND due_date < CURDATE()", [uid]);
  const [tasks] = await db.query('SELECT * FROM biosecurity_tasks WHERE user_id = ? ORDER BY due_date ASC, id ASC', [uid]);
  const [visitors] = await db.query('SELECT * FROM visitor_logs WHERE user_id = ? ORDER BY visit_date DESC, id DESC', [uid]);
  const [upcoming] = await db.query(
    "SELECT * FROM biosecurity_tasks WHERE user_id = ? AND status = 'Pending' AND due_date <= DATE_ADD(CURDATE(), INTERVAL 3 DAY) ORDER BY due_date ASC", [uid]);
  res.json({
    tasks, visitors,
    reminders: {
      missed: tasks.filter((t) => t.status === 'Missed'),
      due_soon: upcoming
    }
  });
}));

router.get('/tasks', ah(async (req, res) => {
  const uid = req.user.id;
  await db.query("UPDATE biosecurity_tasks SET status = 'Missed' WHERE user_id = ? AND status = 'Pending' AND due_date < CURDATE()", [uid]);
  const params = [uid];
  const range = v.dateRange(req, 'due_date', params);
  const [rows] = await db.query(`SELECT * FROM biosecurity_tasks WHERE user_id = ?${range} ORDER BY due_date DESC, id DESC`, params);
  res.json(rows);
}));
router.get('/visitors', ah(async (req, res) => {
  const params = [req.user.id];
  const range = v.dateRange(req, 'visit_date', params);
  const [rows] = await db.query(`SELECT * FROM visitor_logs WHERE user_id = ?${range} ORDER BY visit_date DESC, id DESC`, params);
  res.json(rows);
}));

router.get('/report', ah(async (req, res) => {
  const uid = req.user.id;
  await db.query("UPDATE biosecurity_tasks SET status = 'Missed' WHERE user_id = ? AND status = 'Pending' AND due_date < CURDATE()", [uid]);
  const [byStatus] = await db.query('SELECT status, COUNT(*) AS n FROM biosecurity_tasks WHERE user_id = ? GROUP BY status', [uid]);
  const s = { Completed: 0, Pending: 0, Missed: 0 };
  byStatus.forEach((r) => { s[r.status] = Number(r.n); });
  const [byCategory] = await db.query(
    `SELECT category, SUM(status='Completed') AS completed, SUM(status='Missed') AS missed, SUM(status='Pending') AS pending
     FROM biosecurity_tasks WHERE user_id = ? GROUP BY category`, [uid]);
  const [byMonth] = await db.query(
    `SELECT DATE_FORMAT(due_date, '%Y-%m') AS month, SUM(status='Completed') AS completed, SUM(status='Missed') AS missed
     FROM biosecurity_tasks WHERE user_id = ? AND due_date <= CURDATE() GROUP BY month ORDER BY month ASC`, [uid]);
  const [[vis]] = await db.query('SELECT COUNT(*) AS total, COALESCE(SUM(sanitized_entry),0) AS sanitized FROM visitor_logs WHERE user_id = ?', [uid]);
  const due = s.Completed + s.Missed; // tasks whose outcome is known
  res.json({
    totals: { ...s, total: s.Completed + s.Pending + s.Missed },
    compliance_rate_pct: due > 0 ? Number(((s.Completed / due) * 100).toFixed(1)) : null,
    formula: 'Compliance rate = Completed / (Completed + Missed) x 100. Pending tasks that are not yet due are excluded.',
    byCategory: byCategory.map((r) => ({ category: r.category, completed: Number(r.completed), missed: Number(r.missed), pending: Number(r.pending) })),
    byMonth: byMonth.map((r) => ({ month: r.month, completed: Number(r.completed), missed: Number(r.missed) })),
    visitors: { total: Number(vis.total), sanitized: Number(vis.sanitized), sanitized_rate_pct: Number(vis.total) > 0 ? Number(((Number(vis.sanitized) / Number(vis.total)) * 100).toFixed(1)) : null }
  });
}));

// Creates one task, or a repeating schedule (Daily/Weekly/Monthly x occurrences)
router.post('/tasks', ah(async (req, res) => {
  const err = taskInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const repeat = b.repeat || 'None';
  if (!v.oneOf(repeat, REPEATS)) return v.bad(res, 'Invalid repeat option.');
  const count = repeat === 'None' ? 1 : Number(b.occurrences || 4);
  if (!Number.isInteger(count) || count < 1 || count > 52) return v.bad(res, 'Occurrences must be between 1 and 52.');
  const ids = [];
  for (let i = 0; i < count; i += 1) {
    const [r] = await db.query('INSERT INTO biosecurity_tasks (user_id, task_title, category, due_date) VALUES (?, ?, ?, ?)',
      [req.user.id, b.task_title.trim(), b.category, addInterval(b.due_date, repeat, i)]);
    ids.push(r.insertId);
  }
  res.status(201).json({ id: ids[0], created: ids.length });
}));

router.put('/tasks/:id', ah(async (req, res) => {
  const err = taskInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const [r] = await db.query('UPDATE biosecurity_tasks SET task_title=?, category=?, due_date=? WHERE id=? AND user_id=?',
    [b.task_title.trim(), b.category, b.due_date, req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Task');
  res.json({ message: 'Task updated.' });
}));

router.patch('/tasks/:id/complete', ah(async (req, res) => {
  const [r] = await db.query("UPDATE biosecurity_tasks SET status = 'Completed', completed_at = NOW() WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Task');
  res.json({ message: 'Task marked as completed.' });
}));

router.patch('/tasks/:id/reopen', ah(async (req, res) => {
  const [r] = await db.query("UPDATE biosecurity_tasks SET status = IF(due_date < CURDATE(), 'Missed', 'Pending'), completed_at = NULL WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Task');
  res.json({ message: 'Task reopened.' });
}));

router.delete('/tasks/:id', ah(async (req, res) => {
  const [r] = await db.query('DELETE FROM biosecurity_tasks WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Task');
  res.json({ message: 'Task deleted.' });
}));

router.post('/visitors', ah(async (req, res) => {
  const err = visitorInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const [r] = await db.query('INSERT INTO visitor_logs (user_id, visit_date, visitor_name, purpose, vehicle_plate, sanitized_entry) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user.id, b.visit_date, b.visitor_name.trim(), b.purpose.trim(), (b.vehicle_plate || '').trim() || 'N/A', b.sanitized_entry === false || b.sanitized_entry === 0 ? 0 : 1]);
  res.status(201).json({ id: r.insertId });
}));

router.put('/visitors/:id', ah(async (req, res) => {
  const err = visitorInput(req.body); if (err) return v.bad(res, err);
  const b = req.body;
  const [r] = await db.query('UPDATE visitor_logs SET visit_date=?, visitor_name=?, purpose=?, vehicle_plate=?, sanitized_entry=? WHERE id=? AND user_id=?',
    [b.visit_date, b.visitor_name.trim(), b.purpose.trim(), (b.vehicle_plate || '').trim() || 'N/A', b.sanitized_entry === false || b.sanitized_entry === 0 ? 0 : 1, req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Visitor log');
  res.json({ message: 'Visitor log updated.' });
}));

router.delete('/visitors/:id', ah(async (req, res) => {
  const [r] = await db.query('DELETE FROM visitor_logs WHERE id=? AND user_id=?', [req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Visitor log');
  res.json({ message: 'Visitor log deleted.' });
}));

module.exports = router;
