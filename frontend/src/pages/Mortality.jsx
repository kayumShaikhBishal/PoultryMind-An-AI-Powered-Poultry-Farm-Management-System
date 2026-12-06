// frontend/src/pages/Mortality.jsx
import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { Bar } from 'react-chartjs-2';

export default function Mortality() {
  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ mortality_date: new Date().toISOString().slice(0, 10), bird_category: 'Layer', quantity: '', cause_note: '' });

  const load = () => api.get('/operations/mortality').then((res) => setRecords(res.data));
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/operations/mortality', form);
    setForm({ ...form, quantity: '', cause_note: '' });
    load();
  };

  const ordered = [...records].reverse();

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Mortality Management</h2>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-title">Record Bird Mortality</div>
        <form onSubmit={handleSubmit} className="form-grid">
          <input className="input" type="date" value={form.mortality_date} onChange={(e) => setForm({ ...form, mortality_date: e.target.value })} required />
          <select value={form.bird_category} onChange={(e) => setForm({ ...form, bird_category: e.target.value })}>
            <option>Layer</option><option>Broiler</option><option>Chick</option><option>Breeder</option>
          </select>
          <input className="input" type="number" min="1" placeholder="Quantity" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required />
          <input className="input" type="text" placeholder="Suspected cause / observation note" value={form.cause_note} onChange={(e) => setForm({ ...form, cause_note: e.target.value })} />
          <button className="btn" type="submit">Log Mortality</button>
        </form>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-title">Mortality Trend</div>
        <Bar data={{
          labels: ordered.map((r) => r.mortality_date),
          datasets: [{ label: 'Birds Lost', data: ordered.map((r) => r.quantity), backgroundColor: '#dc2626' }]
        }} />
      </div>

      <div className="card">
        <div className="card-title">Mortality History</div>
        <table>
          <thead><tr><th>Date</th><th>Category</th><th>Count</th><th>Notes</th><th>Source</th></tr></thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td>{r.mortality_date}</td><td>{r.bird_category}</td><td><strong>{r.quantity}</strong></td><td>{r.cause_note}</td>
                <td>{r.is_sample ? <span className="badge badge-blue">Sample</span> : <span className="badge badge-green">Live</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}