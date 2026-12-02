// Integration tests. Requires MySQL (with setup-db run), the backend (port 5000) and the AI service (port 5001) running.
//   npm run setup-db   then start both services, then:   npm test
const { test, describe, before } = require('node:test');
const assert = require('node:assert/strict');

const API = process.env.API_URL || 'http://localhost:5000/api';
const stamp = Date.now();

async function call(method, path, token, body) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  let data = null;
  try { data = await res.json(); } catch (e) { /* no body */ }
  return { status: res.status, data };
}
const iso = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); return d.toISOString().slice(0, 10); };

let A, B, demo; // tokens

async function register(tag) {
  const r = await call('POST', '/auth/register', null, { full_name: `Tester ${tag}`, email: `t_${tag}_${stamp}@test.edu`, password: 'secret123', farm_name: `Farm ${tag}` });
  assert.equal(r.status, 201, JSON.stringify(r.data));
  return r.data.token;
}

before(async () => {
  A = await register('a');
  B = await register('b');
  const d = await call('POST', '/auth/login', null, { email: 'demo@poultrymind.edu', password: 'Demo@1234' });
  assert.equal(d.status, 200, 'demo login');
  demo = d.data.token;
});

describe('1. Authentication', () => {
  test('rejects invalid registration input', async () => {
    assert.equal((await call('POST', '/auth/register', null, { full_name: 'x', email: 'bad', password: 'secret123', farm_name: 'f' })).status, 400);
    assert.equal((await call('POST', '/auth/register', null, { full_name: 'x', email: 'ok@x.com', password: '123', farm_name: 'f' })).status, 400);
    assert.equal((await call('POST', '/auth/register', null, { email: 'ok@x.com', password: 'secret123' })).status, 400);
  });
  test('duplicate email is refused', async () => {
    const r = await call('POST', '/auth/register', null, { full_name: 'Dup', email: `T_A_${stamp}@TEST.edu`, password: 'secret123', farm_name: 'f' });
    assert.equal(r.status, 409);
  });
  test('login works, wrong password and unknown user are 401, password is hashed', async () => {
    const ok = await call('POST', '/auth/login', null, { email: `t_a_${stamp}@test.edu`, password: 'secret123' });
    assert.equal(ok.status, 200); assert.ok(ok.data.token); assert.equal(ok.data.user.password_hash, undefined);
    assert.equal((await call('POST', '/auth/login', null, { email: `t_a_${stamp}@test.edu`, password: 'nope' })).status, 401);
    assert.equal((await call('POST', '/auth/login', null, { email: 'ghost@x.com', password: 'secret123' })).status, 401);
    assert.equal((await call('POST', '/auth/login', null, { email: 'demo@poultrymind.edu', password: 'wrong' })).status, 401);
  });
  test('profile update and password change', async () => {
    const t = await register('prof');
    const p = await call('PUT', '/auth/profile', t, { full_name: 'New Name', farm_name: 'New Farm' });
    assert.equal(p.status, 200); assert.equal(p.data.user.farm_name, 'New Farm');
    assert.equal((await call('PUT', '/auth/password', t, { current_password: 'bad', new_password: 'another1' })).status, 401);
    assert.equal((await call('PUT', '/auth/password', t, { current_password: 'secret123', new_password: 'another1' })).status, 200);
    const me = await call('GET', '/auth/me', t);
    const re = await call('POST', '/auth/login', null, { email: me.data.user.email, password: 'another1' });
    assert.equal(re.status, 200);
  });
});

describe('14. Unauthorized access protection', () => {
  const paths = ['/dashboard', '/operations/eggs', '/operations/feed', '/operations/mortality', '/operations/flocks', '/operations/inventory',
    '/finance', '/finance/report', '/feed-plans', '/biosecurity', '/biosecurity/report', '/ai/forecast', '/ai/anomalies', '/ai/anomalies/history', '/auth/me'];
  test('every protected endpoint rejects missing and invalid tokens', async () => {
    for (const p of paths) {
      assert.equal((await call('GET', p)).status, 401, `no token ${p}`);
      assert.equal((await call('GET', p, 'garbage.token.value')).status, 401, `bad token ${p}`);
    }
  });
  test('a user cannot read, change or delete another user\'s records', async () => {
    const egg = await call('POST', '/operations/eggs', A, { production_date: iso(), eggs_collected: 100 });
    const id = egg.data.id;
    assert.equal((await call('PUT', `/operations/eggs/${id}`, B, { production_date: iso(), eggs_collected: 1 })).status, 404);
    assert.equal((await call('DELETE', `/operations/eggs/${id}`, B)).status, 404);
    assert.equal((await call('GET', '/operations/eggs', B)).data.length, 0);
    const exp = await call('POST', '/finance/expenses', A, { expense_date: iso(), category: 'Feed', description: 'x', amount: 5 });
    assert.equal((await call('DELETE', `/finance/expenses/${exp.data.id}`, B)).status, 404);
    const task = await call('POST', '/biosecurity/tasks', A, { task_title: 'secret', category: 'Cleaning', due_date: iso(1) });
    assert.equal((await call('PATCH', `/biosecurity/tasks/${task.data.id}/complete`, B)).status, 404);
    assert.equal((await call('GET', '/operations/eggs', A)).data.length, 1);
  });
});

describe('3. Egg production', () => {
  let U, id;
  before(async () => { U = await register('egg'); });
  test('validation', async () => {
    assert.equal((await call('POST', '/operations/eggs', U, { production_date: 'bad', eggs_collected: 5 })).status, 400);
    assert.equal((await call('POST', '/operations/eggs', U, { production_date: iso(), eggs_collected: -1 })).status, 400);
    assert.equal((await call('POST', '/operations/eggs', U, { production_date: iso(), eggs_collected: 10, damaged_eggs: 11 })).status, 400);
    assert.equal((await call('POST', '/operations/eggs', U, { production_date: iso(), eggs_collected: 'abc' })).status, 400);
  });
  test('create, list, filter, update, report, delete', async () => {
    for (let i = 0; i < 10; i += 1) await call('POST', '/operations/eggs', U, { production_date: iso(-i), eggs_collected: 1000 + i * 10, damaged_eggs: 5 });
    const all = await call('GET', '/operations/eggs', U);
    assert.equal(all.data.length, 10);
    id = all.data.find((r) => r.production_date === iso(0)).id;
    const f = await call('GET', `/operations/eggs?from=${iso(-2)}&to=${iso(0)}`, U);
    assert.equal(f.data.length, 3);
    assert.equal((await call('PUT', `/operations/eggs/${id}`, U, { production_date: iso(0), eggs_collected: 2000, damaged_eggs: 9, notes: 'edited' })).status, 200);
    assert.equal((await call('GET', '/operations/eggs', U)).data.find((r) => r.id === id).eggs_collected, 2000);
    const daily = await call('GET', '/operations/eggs/report?period=daily', U);
    assert.equal(daily.data.rows.length, 10);
    assert.ok(daily.data.rows.every((r) => r.source === 'Live' && typeof r.notes === 'string'), 'daily rows carry source and notes for the chart tooltip');
    assert.ok(daily.data.rows.some((r) => r.notes === 'edited'), 'the day note is returned');
    const monthly = await call('GET', '/operations/eggs/report?period=monthly', U);
    const sumMonthly = monthly.data.rows.reduce((s, r) => s + r.total_eggs, 0);
    const sumAll = (await call('GET', '/operations/eggs', U)).data.reduce((s, r) => s + r.eggs_collected, 0);
    assert.equal(sumMonthly, sumAll, 'monthly report equals sum of records');
    const weekly = await call('GET', '/operations/eggs/report?period=weekly', U);
    assert.equal(weekly.data.rows.reduce((s, r) => s + r.total_eggs, 0), sumAll);
    assert.equal((await call('DELETE', `/operations/eggs/${id}`, U)).status, 200);
    assert.equal((await call('GET', '/operations/eggs', U)).data.length, 9);
  });
});

describe('4. Feed consumption and calculations', () => {
  let U;
  before(async () => { U = await register('feed'); });
  test('total cost = quantity x unit cost, summary by type, edit, delete', async () => {
    assert.equal((await call('POST', '/operations/feed', U, { consumption_date: iso(), feed_type: 'Mash', quantity_kg: 0, unit_cost: 1 })).status, 400);
    assert.equal((await call('POST', '/operations/feed', U, { consumption_date: iso(), feed_type: 'Mash', quantity_kg: 100, unit_cost: -1 })).status, 400);
    await call('POST', '/operations/feed', U, { consumption_date: iso(-1), feed_type: 'Mash', quantity_kg: 100, unit_cost: 0.5 });
    const r2 = await call('POST', '/operations/feed', U, { consumption_date: iso(), feed_type: 'Mash', quantity_kg: 50, unit_cost: 0.6 });
    await call('POST', '/operations/feed', U, { consumption_date: iso(), feed_type: 'Crumble', quantity_kg: 20, unit_cost: 1 });
    const list = await call('GET', '/operations/feed', U);
    assert.equal(Number(list.data.find((x) => x.id === r2.data.id).total_cost), 30);
    const s = await call('GET', '/operations/feed/summary', U);
    const mash = s.data.byType.find((x) => x.feed_type === 'Mash');
    assert.equal(mash.total_kg, 150); assert.equal(mash.total_cost, 80);
    assert.equal(s.data.totals.total_kg, 170); assert.equal(s.data.totals.total_cost, 100);
    assert.equal((await call('PUT', `/operations/feed/${r2.data.id}`, U, { consumption_date: iso(), feed_type: 'Mash', quantity_kg: 60, unit_cost: 0.6 })).status, 200);
    assert.equal(Number((await call('GET', '/operations/feed', U)).data.find((x) => x.id === r2.data.id).total_cost), 36);
    assert.equal((await call('DELETE', `/operations/feed/${r2.data.id}`, U)).status, 200);
    assert.equal((await call('GET', '/operations/feed', U)).data.length, 2);
  });
  test('feed use can deduct from, and restore, inventory stock', async () => {
    const item = await call('POST', '/operations/inventory', U, { item_name: 'Bulk mash', category: 'Feed', quantity: 500, unit: 'kg', reorder_threshold: 100, purchase_price: 250, purchase_date: iso() });
    const inv = item.data.id;
    const f = await call('POST', '/operations/feed', U, { consumption_date: iso(), feed_type: 'Mash', quantity_kg: 200, unit_cost: 0.5, inventory_id: inv });
    assert.equal(f.status, 201);
    const stock = async () => Number((await call('GET', '/operations/inventory', U)).data.find((i) => i.id === inv).quantity);
    assert.equal(await stock(), 300);
    assert.equal((await call('POST', '/operations/feed', U, { consumption_date: iso(), feed_type: 'Mash', quantity_kg: 999, unit_cost: 0.5, inventory_id: inv })).status, 400, 'cannot use more than in stock');
    assert.equal(await stock(), 300);
    await call('PUT', `/operations/feed/${f.data.id}`, U, { consumption_date: iso(), feed_type: 'Mash', quantity_kg: 100, unit_cost: 0.5, inventory_id: inv });
    assert.equal(await stock(), 400);
    await call('DELETE', `/operations/feed/${f.data.id}`, U);
    assert.equal(await stock(), 500);
  });
});

describe('5. Mortality and flock records', () => {
  let U, flock;
  before(async () => {
    U = await register('mort');
    flock = (await call('POST', '/operations/flocks', U, { batch_name: 'B1', bird_type: 'Layer', initial_count: 1000, hatch_date: iso(-100) })).data.id;
  });
  const count = async () => Number((await call('GET', '/operations/flocks', U)).data.find((f) => f.id === flock).current_count);
  test('flock validation and CRUD', async () => {
    assert.equal((await call('POST', '/operations/flocks', U, { batch_name: '', bird_type: 'Layer', initial_count: 5, hatch_date: iso() })).status, 400);
    assert.equal((await call('PUT', `/operations/flocks/${flock}`, U, { batch_name: 'B1 renamed', bird_type: 'Layer', initial_count: 1000, current_count: 1000, hatch_date: iso(-100), status: 'Active' })).status, 200);
    assert.equal(await count(), 1000);
  });
  test('mortality adjusts the flock count on add, edit and delete', async () => {
    assert.equal((await call('POST', '/operations/mortality', U, { mortality_date: iso(), bird_category: 'Layer', quantity: 0 })).status, 400);
    assert.equal((await call('POST', '/operations/mortality', U, { mortality_date: iso(), bird_category: 'Dragon', quantity: 1 })).status, 400);
    const m = await call('POST', '/operations/mortality', U, { mortality_date: iso(), bird_category: 'Layer', quantity: 10, cause_note: 'heat' });
    assert.equal(await count(), 990);
    await call('PUT', `/operations/mortality/${m.data.id}`, U, { mortality_date: iso(), bird_category: 'Layer', quantity: 4, cause_note: 'edited' });
    assert.equal(await count(), 996);
    const rep = await call('GET', '/operations/mortality/report?period=monthly', U);
    assert.equal(rep.data.summary.total_deaths, 4);
    assert.equal(rep.data.byCategory[0].bird_category, 'Layer');
    await call('DELETE', `/operations/mortality/${m.data.id}`, U);
    assert.equal(await count(), 1000);
  });
});

describe('6. Inventory, purchases and finance links', () => {
  let U;
  before(async () => { U = await register('inv'); });
  test('purchase creates ONE expense; restock adds stock; low-stock; history; no double counting', async () => {
    const it = await call('POST', '/operations/inventory', U, { item_name: 'Vaccine X', category: 'Vaccine', quantity: 5, unit: 'vials', reorder_threshold: 10, purchase_price: 100, purchase_date: iso() });
    assert.equal(it.status, 201); assert.ok(it.data.expense_id);
    let fin = await call('GET', '/finance', U);
    assert.equal(fin.data.expenses.length, 1);
    assert.equal(fin.data.expenses[0].category, 'Medicine');
    assert.equal(fin.data.totals.expenses, 100);
    let inv = (await call('GET', '/operations/inventory', U)).data;
    assert.equal(inv[0].is_low_stock, true);

    const rs = await call('POST', `/operations/inventory/${it.data.id}/restock`, U, { quantity: 20, total_price: 300, purchase_date: iso() });
    assert.equal(rs.status, 200); assert.equal(rs.data.new_quantity, 25);
    inv = (await call('GET', '/operations/inventory', U)).data;
    assert.equal(Number(inv[0].quantity), 25); assert.equal(inv[0].is_low_stock, false);

    fin = await call('GET', '/finance', U);
    assert.equal(fin.data.totals.expenses, 400, 'two purchases = two expenses, each counted once');
    const hist = await call('GET', '/operations/inventory/purchases', U);
    assert.equal(hist.data.length, 2);
    assert.equal(Number(hist.data[0].total_cost), 300); assert.equal(Number(hist.data[0].unit_price), 15);

    const noExp = await call('POST', `/operations/inventory/${it.data.id}/restock`, U, { quantity: 1, total_price: 50, record_expense: false });
    assert.equal(noExp.status, 200);
    assert.equal((await call('GET', '/finance', U)).data.totals.expenses, 400, 'record_expense=false adds no expense');

    const upd = await call('PUT', `/operations/inventory/${it.data.id}`, U, { item_name: 'Vaccine X2', category: 'Vaccine', quantity: 3, unit: 'vials', reorder_threshold: 5 });
    assert.equal(upd.status, 200);
    assert.equal((await call('POST', `/operations/inventory/${it.data.id}/restock`, U, { quantity: -5 })).status, 400);
    assert.equal((await call('DELETE', `/operations/inventory/${it.data.id}`, U)).status, 200);
    assert.equal((await call('GET', '/operations/inventory', U)).data.length, 0);
  });
});

describe('7. Expenses, revenue and profit', () => {
  let U;
  before(async () => { U = await register('fin'); });
  test('totals, profit, reports, edit, delete', async () => {
    assert.equal((await call('POST', '/finance/expenses', U, { expense_date: iso(), category: 'Bogus', description: 'x', amount: 5 })).status, 400);
    assert.equal((await call('POST', '/finance/revenue', U, { sale_date: iso(), source: 'Egg Sales', amount: -5 })).status, 400);
    const e1 = await call('POST', '/finance/expenses', U, { expense_date: iso(), category: 'Feed', description: 'Feed', amount: 1800.5 });
    await call('POST', '/finance/expenses', U, { expense_date: iso(-40), category: 'Labor', description: 'Wages', amount: 650 });
    const r1 = await call('POST', '/finance/revenue', U, { sale_date: iso(), source: 'Egg Sales', quantity_desc: '450 trays', amount: 3000.25 });
    await call('POST', '/finance/revenue', U, { sale_date: iso(-40), source: 'Bird Sales', amount: 500 });
    let fin = await call('GET', '/finance', U);
    assert.equal(fin.data.totals.expenses, 2450.5);
    assert.equal(fin.data.totals.revenue, 3500.25);
    assert.equal(fin.data.totals.profit, 1049.75);
    assert.equal(fin.data.byCategory.find((c) => c.category === 'Feed').total, 1800.5);
    const monthly = await call('GET', '/finance/report?period=monthly', U);
    assert.ok(monthly.data.rows.length >= 2);
    assert.equal(monthly.data.rows.reduce((s, r) => s + r.profit, 0).toFixed(2), '1049.75');
    const yearly = await call('GET', '/finance/report?period=yearly', U);
    assert.equal(yearly.data.rows.reduce((s, r) => s + r.expenses, 0).toFixed(2), '2450.50');
    assert.equal((await call('PUT', `/finance/expenses/${e1.data.id}`, U, { expense_date: iso(), category: 'Feed', description: 'Feed', amount: 1000 })).status, 200);
    assert.equal((await call('PUT', `/finance/revenue/${r1.data.id}`, U, { sale_date: iso(), source: 'Egg Sales', quantity_desc: 'x', amount: 2000 })).status, 200);
    fin = await call('GET', '/finance', U);
    assert.equal(fin.data.totals.profit, 850);
    await call('DELETE', `/finance/expenses/${e1.data.id}`, U);
    assert.equal((await call('GET', '/finance', U)).data.totals.expenses, 650);
  });
});

describe('2. Dashboard uses real database values', () => {
  test('empty account shows zeros; data changes the KPIs', async () => {
    const U = await register('dash');
    let d = (await call('GET', '/dashboard', U)).data;
    assert.equal(d.kpis.total_birds, 0); assert.equal(d.kpis.estimated_profit, 0);
    assert.deepEqual(d.activities, []);
    assert.deepEqual(d.charts.revenueBySource, []);
    await call('POST', '/operations/flocks', U, { batch_name: 'F', bird_type: 'Layer', initial_count: 250, hatch_date: iso(-50) });
    await call('POST', '/operations/eggs', U, { production_date: iso(), eggs_collected: 200 });
    await call('POST', '/finance/revenue', U, { sale_date: iso(), source: 'Egg Sales', amount: 90 });
    await call('POST', '/finance/expenses', U, { expense_date: iso(), category: 'Feed', description: 'f', amount: 40 });
    await call('POST', '/operations/inventory', U, { item_name: 'Low', category: 'Supplies', quantity: 1, unit: 'u', reorder_threshold: 5, purchase_price: 0 });
    d = (await call('GET', '/dashboard', U)).data;
    assert.equal(d.kpis.total_birds, 250); assert.equal(d.kpis.daily_eggs, 200);
    assert.equal(d.kpis.total_revenue, 90); assert.equal(d.kpis.total_expenses, 40); assert.equal(d.kpis.estimated_profit, 50);
    assert.equal(d.kpis.low_stock_items, 1);
    assert.ok(d.activities.length >= 3);
    assert.ok(d.notifications.some((n) => n.type === 'Low stock'));
  });
  test('demo account has seeded data', async () => {
    const d = (await call('GET', '/dashboard', demo)).data;
    assert.ok(d.kpis.total_birds > 3000); assert.ok(d.charts.eggTrend.length >= 10);
    assert.ok(d.notifications.length > 0);
    assert.ok(d.charts.expenseByCategory.length > 0);
    assert.ok(d.charts.revenueBySource.some((r) => r.source === 'Egg Sales' && r.total > 0), 'revenue pie data');
    assert.ok(d.activities.some((a) => /\(Tk [\d.]+\)/.test(a.text)), 'amounts are shown in Taka');
    assert.ok(!d.activities.some((a) => a.text.includes('$')), 'no dollar signs');
  });
});

describe('8 & 9. AI forecasting and anomaly detection', () => {
  test('forecast refuses insufficient data and bad periods', async () => {
    const U = await register('ai0');
    const none = await call('GET', '/ai/forecast?days=7', U);
    assert.equal(none.status, 400); assert.match(none.data.message, /Insufficient/);
    await call('POST', '/operations/eggs', U, { production_date: iso(-1), eggs_collected: 100 });
    await call('POST', '/operations/eggs', U, { production_date: iso(), eggs_collected: 110 });
    assert.equal((await call('GET', '/ai/forecast?days=7', U)).status, 400);
    assert.equal((await call('GET', '/ai/forecast?days=0', demo)).status, 400);
    assert.equal((await call('GET', '/ai/forecast?days=61', demo)).status, 400);
    assert.equal((await call('GET', '/ai/forecast?days=abc', demo)).status, 400);
  });
  test('forecast returns actual vs predicted, labels confidence and respects the period', async () => {
    const U = await register('ai1');
    for (let i = 0; i < 12; i += 1) await call('POST', '/operations/eggs', U, { production_date: iso(-i), eggs_collected: 3000 + (i % 3) * 20 });
    const r = await call('GET', '/ai/forecast?days=10', U);
    assert.equal(r.status, 200);
    assert.equal(r.data.forecast.length, 10);
    assert.equal(r.data.historical.length, 12);
    assert.equal(r.data.confidence, 'Moderate');
    assert.ok(r.data.metrics.backtest_mae !== null, 'backtest runs with >= 10 records');
    assert.ok(r.data.forecast.every((f) => f.lower <= f.predicted_eggs && f.predicted_eggs <= f.upper));
    assert.ok(r.data.summary.explanation.length > 50);
    const h = await call('GET', '/ai/forecast/history', U);
    assert.equal(h.data.length, 1);
  });
  test('forecast uses real calendar dates (gaps) and sums several entries on one day', async () => {
    const U = await register('ai2');
    // Straight line 1000 + 10/day with large gaps: next days must be ~1310, 1320, 1330
    const offsets = [-30, -29, -28, -10, -9, -8, -2, -1];
    for (const o of offsets) await call('POST', '/operations/eggs', U, { production_date: iso(o), eggs_collected: 1000 + 10 * (o + 30) });
    await call('POST', '/operations/eggs', U, { production_date: iso(0), eggs_collected: 650 });
    await call('POST', '/operations/eggs', U, { production_date: iso(0), eggs_collected: 650 });
    const r = await call('GET', '/ai/forecast?days=3', U);
    assert.equal(r.status, 200);
    assert.equal(r.data.historical.length, offsets.length + 1);
    assert.equal(r.data.historical.at(-1).actual_eggs, 1300, 'same-day entries are summed');
    [1310, 1320, 1330].forEach((expected, i) => assert.ok(Math.abs(r.data.forecast[i].predicted_eggs - expected) <= 15, `day ${i + 1}: ${r.data.forecast[i].predicted_eggs} vs ${expected}`));
  });
  test('anomaly detection flags the seeded egg drop, feed spike and mortality spike', async () => {
    const r = await call('GET', '/ai/anomalies', demo);
    assert.equal(r.status, 200);
    assert.match(r.data.disclaimer, /NOT confirm disease/);
    const day = iso(-2);
    const types = r.data.alerts.filter((a) => a.date === day).map((a) => a.metric_type).sort();
    assert.deepEqual(types, ['Egg Production', 'Feed Consumption', 'Mortality']);
    const hist = await call('GET', '/ai/anomalies/history', demo);
    assert.ok(hist.data.length >= 3);
    await call('GET', '/ai/anomalies', demo); // re-running does not duplicate alerts
    assert.equal((await call('GET', '/ai/anomalies/history', demo)).data.length, hist.data.length);
    const first = hist.data[0];
    assert.equal((await call('PATCH', `/ai/anomalies/${first.id}/resolve`, demo, {})).status, 200);
    assert.equal((await call('GET', '/ai/anomalies/history', demo)).data.find((a) => a.id === first.id).is_resolved, 1);
    await call('PATCH', `/ai/anomalies/${first.id}/resolve`, demo, { resolved: false });
  });
  test('anomaly detection does not flag a steady farm, and explains thin data', async () => {
    const U = await register('ai3');
    for (let i = 0; i < 10; i += 1) await call('POST', '/operations/eggs', U, { production_date: iso(-i), eggs_collected: 3000 });
    await call('POST', '/operations/feed', U, { consumption_date: iso(), feed_type: 'Mash', quantity_kg: 100, unit_cost: 1 });
    const r = await call('GET', '/ai/anomalies', U);
    assert.equal(r.data.anomaly_count, 0);
    assert.ok(r.data.notes.length >= 2);
  });
  test('alert history is private to each user', async () => {
    assert.equal((await call('GET', '/ai/anomalies/history', B)).data.length, 0);
    const first = (await call('GET', '/ai/anomalies/history', demo)).data[0];
    assert.equal((await call('PATCH', `/ai/anomalies/${first.id}/resolve`, B, {})).status, 404);
  });
});

describe('10. Feed plans', () => {
  test('feed plan CRUD and validation', async () => {
    const U = await register('plan');
    assert.equal((await call('POST', '/feed-plans', U, { plan_name: '', feed_type: 'x', price_per_kg: 1, daily_kg_per_100_birds: 10 })).status, 400);
    assert.equal((await call('POST', '/feed-plans', U, { plan_name: 'P', feed_type: 'x', price_per_kg: 1, daily_kg_per_100_birds: 0 })).status, 400);
    const p = await call('POST', '/feed-plans', U, { plan_name: 'P', feed_type: 'Mash', price_per_kg: 0.5, daily_kg_per_100_birds: 11 });
    assert.equal(p.status, 201);
    assert.equal((await call('PUT', `/feed-plans/${p.data.id}`, U, { plan_name: 'P2', feed_type: 'Mash', price_per_kg: 0.6, daily_kg_per_100_birds: 11 })).status, 200);
    assert.equal(Number((await call('GET', '/feed-plans', U)).data[0].price_per_kg), 0.6);
    assert.equal((await call('GET', '/feed-plans', B)).data.length, 0);
    assert.equal((await call('DELETE', `/feed-plans/${p.data.id}`, U)).status, 200);
    assert.equal((await call('GET', '/feed-plans', demo)).data.length, 3);
  });
});

describe('11. Biosecurity tracker', () => {
  test('tasks, schedules, missed detection, completion, visitors and compliance report', async () => {
    const U = await register('bio');
    assert.equal((await call('POST', '/biosecurity/tasks', U, { task_title: '', category: 'Cleaning', due_date: iso() })).status, 400);
    assert.equal((await call('POST', '/biosecurity/tasks', U, { task_title: 't', category: 'Nope', due_date: iso() })).status, 400);
    const sched = await call('POST', '/biosecurity/tasks', U, { task_title: 'Weekly litter audit', category: 'Cleaning', due_date: iso(1), repeat: 'Weekly', occurrences: 3 });
    assert.equal(sched.data.created, 3);
    const overdue = await call('POST', '/biosecurity/tasks', U, { task_title: 'Overdue gate check', category: 'Entry Protocol', due_date: iso(-3) });
    const done = await call('POST', '/biosecurity/tasks', U, { task_title: 'Footbath', category: 'Disinfection', due_date: iso(0) });
    await call('PATCH', `/biosecurity/tasks/${done.data.id}/complete`, U);
    let g = (await call('GET', '/biosecurity', U)).data;
    assert.equal(g.tasks.length, 5);
    const dates = g.tasks.filter((t) => t.task_title === 'Weekly litter audit').map((t) => t.due_date);
    assert.equal(new Date(dates[1]) - new Date(dates[0]), 7 * 86400000);
    assert.equal(g.tasks.find((t) => t.id === overdue.data.id).status, 'Missed');
    assert.equal(g.tasks.find((t) => t.id === done.data.id).status, 'Completed');
    assert.equal(g.reminders.missed.length, 1);
    assert.ok(g.reminders.due_soon.length >= 1);

    await call('PUT', `/biosecurity/tasks/${overdue.data.id}`, U, { task_title: 'Gate check (rescheduled)', category: 'Entry Protocol', due_date: iso(2) });
    await call('PATCH', `/biosecurity/tasks/${overdue.data.id}/reopen`, U);
    g = (await call('GET', '/biosecurity', U)).data;
    assert.equal(g.tasks.find((t) => t.id === overdue.data.id).status, 'Pending');

    assert.equal((await call('POST', '/biosecurity/visitors', U, { visit_date: iso(), visitor_name: '', purpose: 'x' })).status, 400);
    const v1 = await call('POST', '/biosecurity/visitors', U, { visit_date: iso(), visitor_name: 'Dr. Hasan', purpose: 'Inspection', vehicle_plate: 'DHA-1', sanitized_entry: true });
    await call('POST', '/biosecurity/visitors', U, { visit_date: iso(), visitor_name: 'Driver', purpose: 'Delivery', sanitized_entry: false });
    assert.equal((await call('PUT', `/biosecurity/visitors/${v1.data.id}`, U, { visit_date: iso(), visitor_name: 'Dr. Hasan K', purpose: 'Inspection', sanitized_entry: true })).status, 200);

    const miss = await call('POST', '/biosecurity/tasks', U, { task_title: 'Missed one', category: 'Cleaning', due_date: iso(-5) });
    const rep = (await call('GET', '/biosecurity/report', U)).data;
    assert.equal(rep.totals.Completed, 1); assert.equal(rep.totals.Missed, 1);
    assert.equal(rep.compliance_rate_pct, 50);
    assert.equal(rep.visitors.total, 2); assert.equal(rep.visitors.sanitized_rate_pct, 50);
    assert.ok(rep.byCategory.length >= 2); assert.ok(rep.formula.includes('Completed'));
    assert.equal((await call('DELETE', `/biosecurity/tasks/${miss.data.id}`, U)).status, 200);
    assert.equal((await call('DELETE', `/biosecurity/visitors/${v1.data.id}`, U)).status, 200);
    assert.equal((await call('GET', '/biosecurity', U)).data.visitors.length, 1);
  });
});

describe('List endpoints used by the UI', () => {
  test('feed report, finance lists and biosecurity lists work with date filters', async () => {
    const U = await register('lists');
    await call('POST', '/operations/feed', U, { consumption_date: iso(-1), feed_type: 'Mash', quantity_kg: 10, unit_cost: 2 });
    await call('POST', '/operations/feed', U, { consumption_date: iso(), feed_type: 'Mash', quantity_kg: 30, unit_cost: 2 });
    const fr = await call('GET', '/operations/feed/report?period=monthly', U);
    assert.equal(fr.data.rows.reduce((s, r) => s + r.total_kg, 0), 40);
    assert.equal(fr.data.rows.reduce((s, r) => s + r.total_cost, 0), 80);
    await call('POST', '/finance/expenses', U, { expense_date: iso(-9), category: 'Feed', description: 'a', amount: 1 });
    await call('POST', '/finance/revenue', U, { sale_date: iso(), source: 'Egg Sales', amount: 2 });
    assert.equal((await call('GET', `/finance/expenses?from=${iso(-2)}`, U)).data.length, 0);
    assert.equal((await call('GET', '/finance/expenses', U)).data.length, 1);
    assert.equal((await call('GET', '/finance/revenue', U)).data.length, 1);
    await call('POST', '/biosecurity/tasks', U, { task_title: 't', category: 'Cleaning', due_date: iso(-4) });
    const tasks = await call('GET', '/biosecurity/tasks', U);
    assert.equal(tasks.data.length, 1); assert.equal(tasks.data[0].status, 'Missed');
    assert.equal((await call('GET', '/biosecurity/visitors', U)).data.length, 0);
  });
});

describe('Server robustness', () => {
  test('unknown endpoints and malformed JSON are handled without leaking internals', async () => {
    assert.equal((await call('GET', '/nope')).status, 404);
    const res = await fetch(`${API}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad json' });
    assert.equal(res.status, 400);
    const sqlish = await call('POST', '/auth/login', null, { email: "' OR 1=1 --", password: 'x' });
    assert.equal(sqlish.status, 401);
  });
});
