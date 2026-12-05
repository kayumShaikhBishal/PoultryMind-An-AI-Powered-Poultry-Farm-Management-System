const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  const uid = req.user.id;
  // Auto-mark overdue pending tasks as Missed
  await db.query(
    'UPDATE biosecurity_tasks SET status = "Missed" WHERE user_id = ? AND status = "Pending" AND due_date < CURDATE()',
    [uid]
  );
  const [tasks] = await db.query('SELECT * FROM biosecurity_tasks WHERE user_id = ? ORDER BY due_date ASC', [uid]);
  const [visitors] = await db.query('SELECT * FROM visitor_logs WHERE user_id = ? ORDER BY visit_date DESC', [uid]);
  res.json({ tasks, visitors });
});

router.post('/tasks', auth, async (req, res) => {
  const { task_title, category, due_date } = req.body;
  const [result] = await db.query(
    'INSERT INTO biosecurity_tasks (user_id, task_title, category, due_date) VALUES (?, ?, ?, ?)',
    [req.user.id, task_title, category, due_date]
  );
  res.status(201).json({ id: result.insertId });
});

router.patch('/tasks/:id/complete', auth, async (req, res) => {
  await db.query(
    'UPDATE biosecurity_tasks SET status = "Completed", completed_at = NOW() WHERE id = ? AND user_id = ?',
    [req.params.id, req.user.id]
  );
  res.json({ message: 'Task marked as completed.' });
});

router.post('/visitors', auth, async (req, res) => {
  const { visit_date, visitor_name, purpose, vehicle_plate, sanitized_entry } = req.body;
  const [result] = await db.query(
    'INSERT INTO visitor_logs (user_id, visit_date, visitor_name, purpose, vehicle_plate, sanitized_entry) VALUES (?, ?, ?, ?, ?, ?)',
    [req.user.id, visit_date, visitor_name, purpose, vehicle_plate || 'N/A', sanitized_entry ? 1 : 0]
  );
  res.status(201).json({ id: result.insertId });
});

module.exports = router;