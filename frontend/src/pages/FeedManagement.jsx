// frontend/src/pages/FeedManagement.jsx
import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { Line } from 'react-chartjs-2';

export default function FeedManagement() {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ consumption_date: new Date().toISOString().slice(0, 10), feed_type: 'Layer Mash Premium', quantity_kg: '', unit_cost: 0.52 });

  const load = () => api.get('/operations/feed').then((res) => setRecords(res.data));
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/operations/feed', form);
    setForm({ ...form, quantity_kg: '' });
    load();
  };

  const ordered = [...records].reverse();

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Feed Consumption Management</h2>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-title">Log Daily Feed Usage</div>
        <form onSubmit={handleSubmit} className="form-grid">
          <input className="input" type="date" value={form.consumption_date} onChange={(e) => setForm({ ...form, consumption_date: e.target.value })} required />
          <select value={form.feed_type} onChange={(e) => setForm({ ...form, feed_type: e.target.value })}>
            <option>Layer Mash Premium</option>
            <option>Grower Crumble</option>
            <option>Starter Pellet</option>
            <option>Calcium & Shell Supplement</option>
          </select>
          <input className="input" type="number" step="0.1" placeholder="Quantity (kg)" value={form.quantity_kg} onChange={(e) => setForm({ ...form, quantity_kg: e.target.value })} required />
          <input className="input" type="number" step="0.01" placeholder="Cost per kg ($)" value={form.unit_cost} onChange={(e) => setForm({ ...form, unit_cost: e.target.value })} required />
          <button className="btn" type="submit">Save Entry</button>
        </form>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-title">Feed Usage Trend (kg)</div>
        <Line data={{
          labels: ordered.map((r) => r.consumption_date),
          datasets: [{ label: 'Daily Feed (kg)', data: ordered.map((r) => r.quantity_kg), borderColor: '#0284c7', tension: 0.25 }]
        }} />
      </div>

      <div className="card">
        <div className="card-title">Feed Consumption History</div>
        <table>
          <thead><tr><th>Date</th><th>Feed Type</th><th>Quantity (kg)</th><th>Unit Cost</th><th>Total Cost</th><th>Type</th></tr></thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td>{r.consumption_date}</td><td>{r.feed_type}</td><td>{r.quantity_kg} kg</td>
                <td>${Number(r.unit_cost).toFixed(2)}</td><td><strong>${Number(r.total_cost).toFixed(2)}</strong></td>
                <td>{r.is_sample ? <span className="badge badge-blue">Sample</span> : <span className="badge badge-green">Live</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}