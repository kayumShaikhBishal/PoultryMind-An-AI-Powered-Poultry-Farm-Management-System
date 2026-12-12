import React, { useEffect, useMemo, useState } from 'react';
import api from '../api/axios';
import CrudManager from '../components/CrudManager';
import { Bar } from '../components/charts';
import { Alert, Empty, PageHeader } from '../components/ui';
import { simulate } from '../utils/simulate';
import { money, num } from '../utils/format';

export default function FeedOptimizer() {
  const [plans, setPlans] = useState([]);
  const [key, setKey] = useState(0);
  const [params, setParams] = useState({ birds: 4000, days: 30, layingRatePct: 85, eggPrice: 12, otherDailyCost: 0 });
  const [rates, setRates] = useState({}); // optional per-plan laying-rate override
  const [off, setOff] = useState({});     // plans excluded from the comparison

  useEffect(() => { api.get('/feed-plans').then((r) => setPlans(r.data)).catch(() => {}); }, [key]);
  useEffect(() => {
    api.get('/operations/flocks').then((r) => {
      const n = r.data.filter((f) => f.status === 'Active').reduce((s, f) => s + Number(f.current_count), 0);
      if (n > 0) setParams((p) => ({ ...p, birds: n }));
    }).catch(() => {});
  }, []);
  const setP = (k, v) => setParams((p) => ({ ...p, [k]: v }));

  const results = useMemo(() => plans.filter((p) => !off[p.id]).map((plan) => ({
    plan, rate: rates[plan.id] === undefined || rates[plan.id] === '' ? params.layingRatePct : rates[plan.id],
    r: simulate(plan, { ...params, layingRatePct: rates[plan.id] === undefined || rates[plan.id] === '' ? params.layingRatePct : rates[plan.id] })
  })), [plans, params, rates, off]);

  const cheapest = results.length ? results.reduce((a, b) => (b.r.feedCost < a.r.feedCost ? b : a)) : null;
  const best = results.length ? results.reduce((a, b) => (b.r.profit > a.r.profit ? b : a)) : null;
  const chart = {
    labels: results.map((x) => x.plan.plan_name),
    datasets: [
      { label: 'Total cost', data: results.map((x) => Number(x.r.totalCost.toFixed(2))), backgroundColor: '#e5484d', pmFormat: 'money' },
      { label: 'Revenue', data: results.map((x) => Number(x.r.revenue.toFixed(2))), backgroundColor: '#1f9d55', pmFormat: 'money' },
      { label: 'Profit', data: results.map((x) => Number(x.r.profit.toFixed(2))), backgroundColor: '#2f7fd1', pmFormat: 'money' }
    ]
  };

  const fields = [
    { name: 'plan_name', label: 'Plan name', placeholder: 'e.g. Plan D - Local mix' },
    { name: 'feed_type', label: 'Feed type', placeholder: 'e.g. Local Layer Mix' },
    { name: 'price_per_kg', label: 'Price per kg (Tk)', type: 'number', min: 0, step: 0.01 },
    { name: 'daily_kg_per_100_birds', label: 'Daily feed per 100 birds (kg)', type: 'number', min: 0.01, step: 0.01, default: 11 },
    { name: 'notes', label: 'Notes (optional)', required: false }
  ];

  return (
    <>
      <PageHeader title="Feed Cost Optimization & Profit Simulation" subtitle="Compare feed plans and see projected cost, revenue and profit. Change any value and results update instantly." />
      <CrudManager title="Feed Plan" endpoint="/feed-plans" fields={fields} addLabel="Add feed plan" onChange={() => setKey((k) => k + 1)}
        columns={[{ key: 'plan_name', label: 'Plan' }, { key: 'feed_type', label: 'Feed type' }, { key: 'price_per_kg', label: 'Price / kg', render: (r) => money(r.price_per_kg) },
          { key: 'daily_kg_per_100_birds', label: 'Daily kg / 100 birds' }, { key: 'notes', label: 'Notes' }]} />

      <div className="card" style={{ marginBottom: '1.25rem' }}>
        <div className="card-title">Simulation inputs</div>
        <div className="form-grid">
          <div className="field"><label htmlFor="sim-birds">Number of birds</label><input id="sim-birds" className="input" type="number" min="0" value={params.birds} onChange={(e) => setP('birds', e.target.value)} /></div>
          <div className="field"><label htmlFor="sim-days">Days to project</label><input id="sim-days" className="input" type="number" min="1" value={params.days} onChange={(e) => setP('days', e.target.value)} /></div>
          <div className="field"><label htmlFor="sim-rate">Laying rate (% of birds per day)</label><input id="sim-rate" className="input" type="number" min="0" max="100" value={params.layingRatePct} onChange={(e) => setP('layingRatePct', e.target.value)} /></div>
          <div className="field"><label htmlFor="sim-price">Selling price per egg (Tk)</label><input id="sim-price" className="input" type="number" min="0" step="0.01" value={params.eggPrice} onChange={(e) => setP('eggPrice', e.target.value)} /></div>
          <div className="field"><label htmlFor="sim-other">Other daily costs (Tk: labor, power...)</label><input id="sim-other" className="input" type="number" min="0" step="0.01" value={params.otherDailyCost} onChange={(e) => setP('otherDailyCost', e.target.value)} /></div>
        </div>
      </div>

      {plans.length === 0 ? <Empty>Add at least one feed plan above to run a simulation.</Empty> : (
        <>
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div className="card-title">Plan comparison</div>
            <div className="table-wrap"><table>
              <thead><tr><th>Include</th><th>Plan</th><th>Laying rate %</th><th>Feed (kg)</th><th>Feed cost</th><th>Other costs</th><th>Total cost</th><th>Eggs</th><th>Revenue</th><th>Profit</th><th>Cost / egg</th></tr></thead>
              <tbody>
                {plans.map((p) => {
                  const x = results.find((y) => y.plan.id === p.id);
                  return (
                    <tr key={p.id} style={off[p.id] ? { opacity: 0.45 } : undefined}>
                      <td><input type="checkbox" aria-label={`Include ${p.plan_name}`} checked={!off[p.id]} onChange={(e) => setOff({ ...off, [p.id]: !e.target.checked })} /></td>
                      <td>{p.plan_name}{x && best && x.plan.id === best.plan.id && <span className="badge badge-green" style={{ marginLeft: 6 }}>Highest profit</span>}
                        {x && cheapest && x.plan.id === cheapest.plan.id && <span className="badge badge-blue" style={{ marginLeft: 6 }}>Lowest feed cost</span>}</td>
                      <td><input className="input" style={{ width: 80 }} type="number" min="0" max="100" aria-label={`Laying rate for ${p.plan_name}`} placeholder={String(params.layingRatePct)} value={rates[p.id] ?? ''} onChange={(e) => setRates({ ...rates, [p.id]: e.target.value })} /></td>
                      {x ? (<><td>{num(Math.round(x.r.totalKg))}</td><td>{money(x.r.feedCost)}</td><td>{money(x.r.otherCost)}</td><td>{money(x.r.totalCost)}</td>
                        <td>{num(Math.round(x.r.eggs))}</td><td>{money(x.r.revenue)}</td><td style={{ fontWeight: 700, color: x.r.profit < 0 ? 'var(--danger)' : undefined }}>{money(x.r.profit)}</td>
                        <td>{x.r.costPerEgg === null ? '-' : money(x.r.costPerEgg)}</td></>) : <td colSpan="8" className="muted">Excluded</td>}
                    </tr>
                  );
                })}
              </tbody>
            </table></div>
            <p className="note">The laying rate box on each row is optional. Leave it blank to use the shared rate, or enter a different rate if you expect a feed to change production.</p>
          </div>

          {results.length > 0 && <div className="card" style={{ marginBottom: '1.25rem' }}><div className="card-title">Cost, revenue and profit by plan</div><div className="chart-box"><Bar data={chart} /></div></div>}

          <Alert type="warning">The cheapest feed is not automatically the best choice. This tool compares cost and projected profit only. It cannot judge nutrition, bird health or whether a different feed changes egg production, so use the per-plan laying rate and your veterinarian's or nutritionist's advice.</Alert>

          <div className="card">
            <div className="card-title">Formulas and assumptions</div>
            <ul className="formulas">
              <li>Daily feed (kg) = daily kg per 100 birds x birds / 100</li>
              <li>Total feed (kg) = daily feed x days</li>
              <li>Feed cost = total feed x price per kg</li>
              <li>Other costs = other daily costs x days</li>
              <li>Total cost = feed cost + other costs</li>
              <li>Eggs produced = birds x laying rate % / 100 x days</li>
              <li>Revenue = eggs produced x selling price per egg</li>
              <li>Profit = revenue - total cost; Cost per egg = total cost / eggs produced</li>
            </ul>
            <p className="note">Assumes a constant flock size and laying rate, a constant egg price, no mortality or egg losses, and that all eggs are sold. These are projections, not guarantees.</p>
          </div>
        </>
      )}
    </>
  );
}
