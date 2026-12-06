// frontend/src/pages/FeedOptimizer.jsx (Feature 3)
import React, { useState } from 'react';
import { Bar } from 'react-chartjs-2';

export default function FeedOptimizer() {
  const [flockSize, setFlockSize] = useState(3950);
  const [expectedEggsPerDay, setExpectedEggsPerDay] = useState(3380);
  const [eggPricePerUnit, setEggPricePerUnit] = useState(0.12);
  const [horizonDays, setHorizonDays] = useState(30);

  const [plans, setPlans] = useState([
    { name: 'Current Standard Layer Mash', pricePerKg: 0.52, gramsPerBirdDay: 112 },
    { name: 'Bulk Cooperative Formula', pricePerKg: 0.47, gramsPerBirdDay: 115 },
    { name: 'High-Density Protein Pellet', pricePerKg: 0.58, gramsPerBirdDay: 104 }
  ]);

  const updatePlan = (idx, field, val) => {
    const copy = [...plans];
    copy[idx][field] = field === 'name' ? val : Number(val);
    setPlans(copy);
  };

  const results = plans.map((p) => {
    const totalKg = (flockSize * (p.gramsPerBirdDay / 1000)) * horizonDays;
    const totalFeedCost = totalKg * p.pricePerKg;
    const projectedRevenue = expectedEggsPerDay * eggPricePerUnit * horizonDays;
    const grossMarginOverFeed = projectedRevenue - totalFeedCost;
    return { ...p, totalKg, totalFeedCost, projectedRevenue, grossMarginOverFeed };
  });

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Feed Cost Optimization & Profit Simulator</h2>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-title">Farm Baseline Parameters</div>
        <div className="form-grid">
          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Active Flock Size (Birds)</label>
            <input className="input" type="number" value={flockSize} onChange={(e) => setFlockSize(Number(e.target.value))} />
          </div>
          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Expected Daily Eggs</label>
            <input className="input" type="number" value={expectedEggsPerDay} onChange={(e) => setExpectedEggsPerDay(Number(e.target.value))} />
          </div>
          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Sale Price per Egg ($)</label>
            <input className="input" type="number" step="0.01" value={eggPricePerUnit} onChange={(e) => setEggPricePerUnit(Number(e.target.value))} />
          </div>
          <div>
            <label style={{ fontSize: '0.8rem', fontWeight: 600 }}>Simulation Window (Days)</label>
            <input className="input" type="number" value={horizonDays} onChange={(e) => setHorizonDays(Number(e.target.value))} />
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-title">Configure Alternative Feed Plans</div>
        <table>
          <thead><tr><th>Plan Name</th><th>Price / kg ($)</th><th>Intake (g / bird / day)</th><th>{horizonDays}-Day Feed (kg)</th><th>Projected Feed Cost</th><th>Margin Over Feed</th></tr></thead>
          <tbody>
            {results.map((r, i) => (
              <tr key={i}>
                <td><input className="input" value={r.name} onChange={(e) => updatePlan(i, 'name', e.target.value)} /></td>
                <td><input className="input" type="number" step="0.01" value={r.pricePerKg} onChange={(e) => updatePlan(i, 'pricePerKg', e.target.value)} /></td>
                <td><input className="input" type="number" value={r.gramsPerBirdDay} onChange={(e) => updatePlan(i, 'gramsPerBirdDay', e.target.value)} /></td>
                <td>{r.totalKg.toLocaleString(undefined, { maximumFractionDigits: 0 })} kg</td>
                <td><strong>${r.totalFeedCost.toLocaleString(undefined, { maximumFractionDigits: 2 })}</strong></td>
                <td style={{ color: '#16a34a', fontWeight: 700 }}>${r.grossMarginOverFeed.toLocaleString(undefined, { maximumFractionDigits: 2 })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Feed Cost vs. Income Over Feed Cost ({horizonDays} Days)</div>
          <Bar data={{
            labels: results.map((r) => r.name),
            datasets: [
              { label: 'Total Feed Cost ($)', data: results.map((r) => r.totalFeedCost.toFixed(2)), backgroundColor: '#dc2626' },
              { label: 'Net Margin Over Feed ($)', data: results.map((r) => r.grossMarginOverFeed.toFixed(2)), backgroundColor: '#16a34a' }
            ]
          }} />
        </div>

        <div className="card" style={{ background: '#f8fafc' }}>
          <div className="card-title">Model Transparency & Nutritional Caveat</div>
          <ul style={{ paddingLeft: '1.2rem', lineHeight: 1.65, fontSize: '0.88rem', color: '#334155' }}>
            <li><strong>Formula:</strong> Total Cost = Flock Size × (Daily Intake g / 1000) × Days × Price/kg.</li>
            <li><strong>Constant Output Assumption:</strong> Simulation holds daily egg output constant to isolate pure feed expenditure differences.</li>
            <li><strong>Biological Limitation:</strong> Lower-cost feed formulations do <em>not</em> automatically maintain egg laying rates or bird immunity; metabolizable energy (ME) and crude protein levels must still meet breed standards.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}