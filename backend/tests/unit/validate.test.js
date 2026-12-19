// Unit tests for middleware/validate.js (input validation helpers). No database needed.
const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const v = require('../../middleware/validate');
const { fakeRes } = require('./helpers');

describe('isDate()', () => {
  test('accepts real dates in YYYY-MM-DD format', () => {
    assert.equal(v.isDate('2026-12-19'), true);
    assert.equal(v.isDate('2024-02-29'), true);
  });
  test('rejects wrong formats, impossible dates and non-strings', () => {
    assert.equal(v.isDate('19-12-2026'), false);
    assert.equal(v.isDate('2026/12/19'), false);
    assert.equal(v.isDate('2026-13-45'), false);
    assert.equal(v.isDate(''), false);
    assert.equal(v.isDate(undefined), false);
    assert.equal(v.isDate(20261219), false);
  });
});

describe('num() and isInt()', () => {
  test('num() converts numbers and numeric strings', () => {
    assert.equal(v.num('12.5'), 12.5);
    assert.equal(v.num(7), 7);
    assert.equal(v.num('0'), 0);
  });
  test('num() treats empty, null and undefined as NaN (not 0)', () => {
    assert.ok(Number.isNaN(v.num('')));
    assert.ok(Number.isNaN(v.num(null)));
    assert.ok(Number.isNaN(v.num(undefined)));
    assert.ok(Number.isNaN(v.num('abc')));
  });
  test('isInt() accepts whole numbers only', () => {
    assert.equal(v.isInt(100), true);
    assert.equal(v.isInt('25'), true);
    assert.equal(v.isInt(0), true);
    assert.equal(v.isInt(2.5), false);
    assert.equal(v.isInt(''), false);
    assert.equal(v.isInt('ten'), false);
  });
});

describe('text()', () => {
  test('required text must be present and within the length limit', () => {
    assert.equal(v.text('Batch A', 80), true);
    assert.equal(v.text('', 80), false);
    assert.equal(v.text('   ', 80), false);
    assert.equal(v.text(undefined, 80), false);
    assert.equal(v.text('x'.repeat(81), 80), false);
    assert.equal(v.text('x'.repeat(80), 80), true);
  });
  test('optional text may be empty but still has a length limit', () => {
    assert.equal(v.text('', 40, { required: false }), true);
    assert.equal(v.text(undefined, 40, { required: false }), true);
    assert.equal(v.text('x'.repeat(41), 40, { required: false }), false);
  });
  test('non-string values are rejected', () => {
    assert.equal(v.text(12345, 80), false);
    assert.equal(v.text({ a: 1 }, 80), false);
  });
});

describe('oneOf()', () => {
  test('only allows values from the list', () => {
    const cats = ['Feed', 'Medicine', 'Vaccine', 'Supplies'];
    assert.equal(v.oneOf('Feed', cats), true);
    assert.equal(v.oneOf('feed', cats), false);
    assert.equal(v.oneOf('Toys', cats), false);
  });
});

describe('dateRange()', () => {
  test('adds safe placeholders for valid from/to filters', () => {
    const params = [5];
    const sql = v.dateRange({ query: { from: '2026-12-01', to: '2026-12-19' } }, 'sale_date', params);
    assert.equal(sql, ' AND sale_date >= ? AND sale_date <= ?');
    assert.deepEqual(params, [5, '2026-12-01', '2026-12-19']);
  });
  test('ignores missing or invalid dates (no SQL injection through the query string)', () => {
    const params = [];
    const sql = v.dateRange({ query: { from: "2026-01-01' OR 1=1 --", to: 'yesterday' } }, 'sale_date', params);
    assert.equal(sql, '');
    assert.deepEqual(params, []);
    assert.equal(v.dateRange({ query: {} }, 'sale_date', params), '');
  });
});

describe('periodExpr()', () => {
  test('groups by day, week, month or year', () => {
    assert.match(v.periodExpr('daily', 'd'), /%Y-%m-%d/);
    assert.match(v.periodExpr('weekly', 'd'), /WEEKDAY\(d\)/);
    assert.equal(v.periodExpr('monthly', 'd'), "DATE_FORMAT(d, '%Y-%m')");
    assert.equal(v.periodExpr('yearly', 'd'), "DATE_FORMAT(d, '%Y')");
  });
  test('unknown period falls back to daily', () => {
    assert.equal(v.periodExpr('hourly', 'd'), v.periodExpr('daily', 'd'));
  });
});

describe('bad() and notFound() responses', () => {
  test('bad() sends 400 with the message', () => {
    const res = fakeRes();
    v.bad(res, 'A valid date is required.');
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { message: 'A valid date is required.' });
  });
  test('notFound() sends 404 with a default or custom name', () => {
    const r1 = fakeRes(); v.notFound(r1);
    assert.equal(r1.statusCode, 404);
    assert.deepEqual(r1.body, { message: 'Record not found.' });
    const r2 = fakeRes(); v.notFound(r2, 'Flock');
    assert.deepEqual(r2.body, { message: 'Flock not found.' });
  });
});
