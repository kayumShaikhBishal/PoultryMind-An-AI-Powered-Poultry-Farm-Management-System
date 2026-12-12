const express = require('express');
const db = require('../config/db');
const auth = require('../middleware/auth');
const ah = require('../middleware/asyncHandler');

const router = express.Router();
router.use(auth);

router.get('/', ah(async (req, res) => {
  const uid = req.user.id;
  const one = async (sql, params = [uid]) => (await db.query(sql, params))[0][0] || {};

  const birds = await one("SELECT COALESCE(SUM(current_count),0) AS n FROM poultry_flocks WHERE user_id = ? AND status = 'Active'");
  const eggs = await one('SELECT eggs_collected, production_date FROM egg_production WHERE user_id = ? ORDER BY production_date DESC, id DESC LIMIT 1');
  const feed = await one('SELECT COALESCE(SUM(quantity_kg),0) AS kg, COALESCE(SUM(total_cost),0) AS cost FROM feed_consumption WHERE user_id = ?');
  const mortDate = await one('SELECT MAX(mortality_date) AS d FROM mortality_records WHERE user_id = ?');
  const mort = mortDate.d ? await one('SELECT COALESCE(SUM(quantity),0) AS n FROM mortality_records WHERE user_id = ? AND mortality_date = ?', [uid, mortDate.d]) : { n: 0 };
  const exp = await one('SELECT COALESCE(SUM(amount),0) AS t FROM expenses WHERE user_id = ?');
  const rev = await one('SELECT COALESCE(SUM(amount),0) AS t FROM revenue WHERE user_id = ?');

  const [lowStock] = await db.query('SELECT id, item_name, quantity, unit, reorder_threshold FROM inventory WHERE user_id = ? AND quantity <= reorder_threshold ORDER BY item_name', [uid]);
  const [eggTrend] = await db.query(`SELECT * FROM (SELECT production_date, SUM(eggs_collected) AS eggs_collected, SUM(damaged_eggs) AS damaged_eggs, CASE WHEN MIN(COALESCE(is_sample, 0)) = 1 THEN 'Sample' WHEN MAX(COALESCE(is_sample, 0)) = 1 THEN 'Mixed' ELSE 'Live' END AS source, COALESCE(GROUP_CONCAT(NULLIF(TRIM(notes), '') ORDER BY id SEPARATOR '; '), '') AS notes FROM egg_production WHERE user_id = ? GROUP BY production_date ORDER BY production_date DESC LIMIT 14) t ORDER BY production_date ASC`, [uid]);
  const [feedTrend] = await db.query('SELECT * FROM (SELECT consumption_date, SUM(quantity_kg) AS quantity_kg FROM feed_consumption WHERE user_id = ? GROUP BY consumption_date ORDER BY consumption_date DESC LIMIT 14) t ORDER BY consumption_date ASC', [uid]);
  const [mortTrend] = await db.query('SELECT * FROM (SELECT mortality_date, SUM(quantity) AS quantity FROM mortality_records WHERE user_id = ? GROUP BY mortality_date ORDER BY mortality_date DESC LIMIT 14) t ORDER BY mortality_date ASC', [uid]);
  const [expenseByCategory] = await db.query('SELECT category, SUM(amount) AS total FROM expenses WHERE user_id = ? GROUP BY category', [uid]);
  const [revenueBySource] = await db.query('SELECT source, SUM(amount) AS total FROM revenue WHERE user_id = ? GROUP BY source', [uid]);

  await db.query("UPDATE biosecurity_tasks SET status = 'Missed' WHERE user_id = ? AND status = 'Pending' AND due_date < CURDATE()", [uid]);
  const [missed] = await db.query("SELECT id, task_title, due_date FROM biosecurity_tasks WHERE user_id = ? AND status = 'Missed' ORDER BY due_date DESC LIMIT 5", [uid]);
  const [dueSoon] = await db.query("SELECT id, task_title, due_date FROM biosecurity_tasks WHERE user_id = ? AND status = 'Pending' AND due_date <= DATE_ADD(CURDATE(), INTERVAL 3 DAY) ORDER BY due_date LIMIT 5", [uid]);
  const [openAlerts] = await db.query('SELECT id, detected_date, metric_type, severity FROM anomaly_alerts WHERE user_id = ? AND is_resolved = 0 ORDER BY detected_date DESC LIMIT 5', [uid]);

  const [activities] = await db.query(
    `(SELECT 'Egg production' AS type, CONCAT(eggs_collected, ' eggs collected') AS text, production_date AS date, id FROM egg_production WHERE user_id = ?)
     UNION ALL (SELECT 'Feed', CONCAT(quantity_kg, ' kg ', feed_type), consumption_date, id FROM feed_consumption WHERE user_id = ?)
     UNION ALL (SELECT 'Mortality', CONCAT(quantity, ' ', bird_category, ' birds'), mortality_date, id FROM mortality_records WHERE user_id = ?)
     UNION ALL (SELECT 'Expense', CONCAT(description, ' (Tk ', amount, ')'), expense_date, id FROM expenses WHERE user_id = ?)
     UNION ALL (SELECT 'Revenue', CONCAT(source, ' (Tk ', amount, ')'), sale_date, id FROM revenue WHERE user_id = ?)
     UNION ALL (SELECT 'Visitor', CONCAT(visitor_name, ' - ', purpose), visit_date, id FROM visitor_logs WHERE user_id = ?)
     ORDER BY date DESC, id DESC LIMIT 8`, [uid, uid, uid, uid, uid, uid]);

  const notifications = [];
  openAlerts.forEach((a) => notifications.push({ level: a.severity === 'High' ? 'danger' : 'warning', type: 'AI alert', message: `${a.metric_type} anomaly on ${a.detected_date} (${a.severity})`, link: '/ai-anomalies' }));
  lowStock.forEach((i) => notifications.push({ level: 'warning', type: 'Low stock', message: `${i.item_name}: ${i.quantity} ${i.unit} left (threshold ${i.reorder_threshold})`, link: '/inventory' }));
  missed.forEach((t) => notifications.push({ level: 'danger', type: 'Missed task', message: `${t.task_title} (was due ${t.due_date})`, link: '/biosecurity' }));
  dueSoon.forEach((t) => notifications.push({ level: 'info', type: 'Due soon', message: `${t.task_title} (due ${t.due_date})`, link: '/biosecurity' }));

  const totalExpenses = Number(exp.t);
  const totalRevenue = Number(rev.t);
  res.json({
    kpis: {
      total_birds: Number(birds.n),
      daily_eggs: eggs.eggs_collected !== undefined ? Number(eggs.eggs_collected) : 0,
      daily_eggs_date: eggs.production_date || null,
      total_feed_kg: Number(feed.kg),
      daily_mortality: Number(mort.n),
      daily_mortality_date: mortDate.d || null,
      low_stock_items: lowStock.length,
      total_expenses: totalExpenses,
      total_revenue: totalRevenue,
      estimated_profit: Number((totalRevenue - totalExpenses).toFixed(2))
    },
    charts: {
      eggTrend: eggTrend.map((r) => ({ ...r, eggs_collected: Number(r.eggs_collected), damaged_eggs: Number(r.damaged_eggs) })),
      feedTrend: feedTrend.map((r) => ({ ...r, quantity_kg: Number(r.quantity_kg) })),
      mortalityTrend: mortTrend.map((r) => ({ ...r, quantity: Number(r.quantity) })),
      expenseByCategory: expenseByCategory.map((r) => ({ category: r.category, total: Number(r.total) })),
      revenueBySource: revenueBySource.map((r) => ({ source: r.source, total: Number(r.total) }))
    },
    activities,
    notifications
  });
}));

module.exports = router;
