const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/', auth, async (req, res) => {
  const uid = req.user.id;
  try {
    const [[birds]] = await db.query(
      'SELECT COALESCE(SUM(current_count), 0) AS total_birds FROM poultry_flocks WHERE user_id = ? AND status = "Active"',
      [uid]
    );
    const [[latestEggs]] = await db.query(
      'SELECT COALESCE(eggs_collected, 0) AS daily_eggs, production_date FROM egg_production WHERE user_id = ? ORDER BY production_date DESC LIMIT 1',
      [uid]
    );
    const [[feedSum]] = await db.query(
      'SELECT COALESCE(SUM(quantity_kg), 0) AS total_feed_kg FROM feed_consumption WHERE user_id = ?',
      [uid]
    );
    const [[latestMort]] = await db.query(
      'SELECT COALESCE(SUM(quantity), 0) AS daily_mortality FROM mortality_records WHERE user_id = ? AND mortality_date = (SELECT MAX(mortality_date) FROM mortality_records WHERE user_id = ?)',
      [uid, uid]
    );
    const [[lowStock]] = await db.query(
      'SELECT COUNT(*) AS low_stock_count FROM inventory WHERE user_id = ? AND quantity <= reorder_threshold',
      [uid]
    );
    const [[expSum]] = await db.query(
      'SELECT COALESCE(SUM(amount), 0) AS total_expenses FROM expenses WHERE user_id = ?',
      [uid]
    );
    const [[revSum]] = await db.query(
      'SELECT COALESCE(SUM(amount), 0) AS total_revenue FROM revenue WHERE user_id = ?',
      [uid]
    );

    const [eggTrend] = await db.query(
      'SELECT production_date, eggs_collected FROM egg_production WHERE user_id = ? ORDER BY production_date ASC LIMIT 14',
      [uid]
    );
    const [feedTrend] = await db.query(
      'SELECT consumption_date, quantity_kg FROM feed_consumption WHERE user_id = ? ORDER BY consumption_date ASC LIMIT 14',
      [uid]
    );
    const [missedTasks] = await db.query(
      'SELECT id, task_title, category, due_date, status FROM biosecurity_tasks WHERE user_id = ? AND status != "Completed" ORDER BY due_date ASC LIMIT 5',
      [uid]
    );

    const totalExpenses = Number(expSum.total_expenses);
    const totalRevenue = Number(revSum.total_revenue);

    res.json({
      kpis: {
        total_birds: Number(birds.total_birds),
        daily_eggs: latestEggs ? Number(latestEggs.daily_eggs) : 0,
        total_feed_kg: Number(feedSum.total_feed_kg),
        daily_mortality: Number(latestMort.daily_mortality),
        low_stock_items: Number(lowStock.low_stock_count),
        total_expenses: totalExpenses,
        total_revenue: totalRevenue,
        estimated_profit: Number((totalRevenue - totalExpenses).toFixed(2))
      },
      charts: { eggTrend, feedTrend },
      alerts: missedTasks
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load dashboard', error: err.message });
  }
});

module.exports = router;