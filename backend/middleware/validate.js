// Small validation helpers shared by all routes
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
const num = (v) => (v === '' || v === null || v === undefined ? NaN : Number(v));
const isInt = (v) => Number.isInteger(num(v));
const text = (v, max, { required = true } = {}) => {
  if (v === undefined || v === null || String(v).trim() === '') return !required;
  return typeof v === 'string' && v.trim().length <= max;
};
const oneOf = (v, list) => list.includes(v);

// Builds " AND col >= ? AND col <= ?" for optional ?from=&to= query filters
function dateRange(req, col, params) {
  let sql = '';
  const { from, to } = req.query;
  if (from && isDate(from)) { sql += ` AND ${col} >= ?`; params.push(from); }
  if (to && isDate(to)) { sql += ` AND ${col} <= ?`; params.push(to); }
  return sql;
}

// SQL expression that groups a date column by period
function periodExpr(period, col) {
  switch (period) {
    case 'weekly': return `DATE_FORMAT(DATE_SUB(${col}, INTERVAL WEEKDAY(${col}) DAY), '%Y-%m-%d')`;
    case 'monthly': return `DATE_FORMAT(${col}, '%Y-%m')`;
    case 'yearly': return `DATE_FORMAT(${col}, '%Y')`;
    default: return `DATE_FORMAT(${col}, '%Y-%m-%d')`;
  }
}

const bad = (res, message) => res.status(400).json({ message });
const notFound = (res, what = 'Record') => res.status(404).json({ message: `${what} not found.` });

module.exports = { isDate, num, isInt, text, oneOf, dateRange, periodExpr, bad, notFound };
