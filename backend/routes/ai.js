const express = require('express');
const axios = require('axios');
const db = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:5001';

// Feature 1: AI Egg Production Forecasting
router.get('/forecast', auth, async (req, res) => {
  try {
    const horizon = Number(req.query.days || 7);
    const [records] = await db.query(
      'SELECT production_date, eggs_collected FROM egg_production WHERE user_id = ? ORDER BY production_date ASC',
      [req.user.id]
    );
    const response = await axios.post(`${AI_SERVICE_URL}/predict-eggs`, {
      records,
      horizon_days: horizon
    });

    await db.query(
      'INSERT INTO forecasting_records (user_id, horizon_days, predicted_total, model_used) VALUES (?, ?, ?, ?)',
      [req.user.id, horizon, response.data.summary.total_predicted, response.data.model]
    );

    res.json(response.data);
  } catch (err) {
    const detail = err.response?.data?.error || err.message;
    res.status(502).json({ message: 'AI Forecasting service error', error: detail });
  }
});

// Feature 2: AI Farm Anomaly Detection
router.get('/anomalies', auth, async (req, res) => {
  try {
    const uid = req.user.id;
    const [egg_records] = await db.query('SELECT production_date, eggs_collected FROM egg_production WHERE user_id = ?', [uid]);
    const [feed_records] = await db.query('SELECT consumption_date, quantity_kg FROM feed_consumption WHERE user_id = ?', [uid]);
    const [mortality_records] = await db.query('SELECT mortality_date, quantity FROM mortality_records WHERE user_id = ?', [uid]);

    const response = await axios.post(`${AI_SERVICE_URL}/detect-anomalies`, {
      egg_records,
      feed_records,
      mortality_records
    });

    res.json(response.data);
  } catch (err) {
    res.status(502).json({ message: 'AI Anomaly service unavailable', error: err.message });
  }
});

module.exports = router;