const express = require('express');
const axios = require('axios');
const db = require('../config/db');
const auth = require('../middleware/auth');
const ah = require('../middleware/asyncHandler');
const v = require('../middleware/validate');

const router = express.Router();
router.use(auth);
const AI = process.env.AI_SERVICE_URL || 'http://localhost:5001';

function aiError(res, err, label) {
  if (!err.response) {
    return res.status(503).json({ message: `${label}: the Python AI service is not reachable. Start it (ai-service, port 5001).` });
  }
  if (err.response.status === 400 && err.response.data?.error) {
    return res.status(400).json({ message: err.response.data.error });
  }
  return res.status(502).json({ message: `${label} failed.`, detail: err.response.data?.error || err.message });
}

// Feature 1: AI egg production forecasting
router.get('/forecast', ah(async (req, res) => {
  const horizon = req.query.days === undefined ? 7 : Number(req.query.days);
  if (!Number.isInteger(horizon) || horizon < 1 || horizon > 60) return v.bad(res, 'Forecast period must be between 1 and 60 days.');
  const [records] = await db.query(
    'SELECT production_date, SUM(eggs_collected) AS eggs_collected FROM egg_production WHERE user_id = ? GROUP BY production_date ORDER BY production_date ASC', [req.user.id]);
  try {
    const { data } = await axios.post(`${AI}/predict-eggs`, { records: records.map((r) => ({ ...r, eggs_collected: Number(r.eggs_collected) })), horizon_days: horizon }, { timeout: 20000 });
    await db.query('INSERT INTO forecasting_records (user_id, horizon_days, predicted_total, model_used) VALUES (?, ?, ?, ?)',
      [req.user.id, horizon, data.summary.total_predicted, data.model]);
    res.json(data);
  } catch (err) { aiError(res, err, 'Forecasting'); }
}));

router.get('/forecast/history', ah(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM forecasting_records WHERE user_id = ? ORDER BY generated_at DESC, id DESC LIMIT 20', [req.user.id]);
  res.json(rows);
}));

// Feature 2: AI anomaly detection. New alerts are saved so they form an alert history.
router.get('/anomalies', ah(async (req, res) => {
  const uid = req.user.id;
  const [egg_records] = await db.query('SELECT production_date, SUM(eggs_collected) AS eggs_collected FROM egg_production WHERE user_id = ? GROUP BY production_date', [uid]);
  const [feed_records] = await db.query('SELECT consumption_date, SUM(quantity_kg) AS quantity_kg FROM feed_consumption WHERE user_id = ? GROUP BY consumption_date', [uid]);
  const [mortality_records] = await db.query('SELECT mortality_date, SUM(quantity) AS quantity FROM mortality_records WHERE user_id = ? GROUP BY mortality_date', [uid]);
  const num = (rows, k) => rows.map((r) => ({ ...r, [k]: Number(r[k]) }));
  try {
    const { data } = await axios.post(`${AI}/detect-anomalies`, {
      egg_records: num(egg_records, 'eggs_collected'), feed_records: num(feed_records, 'quantity_kg'), mortality_records: num(mortality_records, 'quantity')
    }, { timeout: 20000 });
    for (const a of data.alerts) {
      await db.query(
        `INSERT INTO anomaly_alerts (user_id, detected_date, metric_type, severity, summary) VALUES (?, ?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE severity = VALUES(severity), summary = VALUES(summary)`,
        [uid, a.date, a.metric_type, a.severity, a.summary]);
    }
    res.json(data);
  } catch (err) { aiError(res, err, 'Anomaly detection'); }
}));

router.get('/anomalies/history', ah(async (req, res) => {
  const [rows] = await db.query('SELECT * FROM anomaly_alerts WHERE user_id = ? ORDER BY detected_date DESC, id DESC LIMIT 200', [req.user.id]);
  res.json(rows);
}));

router.patch('/anomalies/:id/resolve', ah(async (req, res) => {
  const resolved = req.body.resolved === false ? 0 : 1;
  const [r] = await db.query('UPDATE anomaly_alerts SET is_resolved = ? WHERE id = ? AND user_id = ?', [resolved, req.params.id, req.user.id]);
  if (!r.affectedRows) return v.notFound(res, 'Alert');
  res.json({ message: resolved ? 'Alert marked as resolved.' : 'Alert reopened.' });
}));

module.exports = router;
