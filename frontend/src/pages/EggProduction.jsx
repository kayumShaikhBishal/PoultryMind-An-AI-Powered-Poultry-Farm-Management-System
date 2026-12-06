import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { Bar } from 'react-chartjs-2';

export default function EggProduction() {
  const [records, setRecords] = useState([]);
  const [viewMode, setViewMode] = useState('daily');
  const [form, setForm] = useState({ production_date: new Date().toISOString().slice(0, 10), eggs_collected: '', damaged_eggs: 0, notes: '' });
  const [editingId, setEditingId] = useState(null);

  const load = () => api.get('/operations/eggs').then((res) => setRecords(res.data));
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (editingId) {
      await api.put(`/operations/eggs/${editingId}`, form);
      setEditingId(null);
    } else {
      await api.post('/operations/eggs', form);
    }
    setForm({ production_date: new Date().toISOString().slice(0, 10), eggs_collected: '', damaged_eggs: 0, notes: '' });
    load();
  };

  const handleEdit = (rec) => {
    setEditingId(rec.id);
    setForm({
      production_date: rec.production_date,
      eggs_collected: rec.eggs_collected,
      damaged_eggs: rec.damaged_eggs,
      notes: rec.notes || ''
    });
  };

  const handleDelete = async (id) => {
    await api.delete(`/operations/eggs/${id}`);
    load();
  };

  // Aggregate daily, weekly, or monthly for Chart.js
  const chronological = [...records].reverse();
  const grouped = {};
  chronological.forEach((r) => {
    const key = viewMode === 'daily'
      ? r.production_date
      : viewMode === 'monthly'
        ? r.production_date.slice(0, 7)
        : `Week of ${r.production_date.slice(0, 8)}01`;
    grouped[key] = (grouped[key] || 0) + Number(r.eggs_collected);
  });

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Egg Production Management</h2>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-title">{editingId ? 'Edit Egg Production Record' : 'Record Daily Egg Collection'}</div>
        <form onSubmit={handleSubmit} className="form-grid">
          <input className="input" type="date" value={form.production_date} onChange={(e) => setForm({ ...form, production_date: e.target.value })} required />
          <input className="input" type="number" min="0" placeholder="Eggs Collected" value={form.eggs_collected} onChange={(e) => setForm({ ...form, eggs_collected: e.target.value })} required />
          <input className="input" type="number" min="0" placeholder="Damaged Eggs" value={form.damaged_eggs} onChange={(e) => setForm({ ...form, damaged_eggs: e.target.value })} />
          <input className="input" type="text" placeholder="Notes (optional)" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          <button className="btn" type="submit">{editingId ? 'Update Record' : 'Add Record'}</button>
        </form>
      </div>

      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-title">
          <span>Production Analytics ({viewMode.toUpperCase()})</span>
          <div style={{ display: 'flex', gap: '8px' }}>
            {['daily', 'weekly', 'monthly'].map((m) => (
              <button key={m} className={`btn ${viewMode === m ? '' : 'btn-outline'}`} onClick={() => setViewMode(m)}>
                {m.charAt(0).toUpperCase() + m.slice(1)}
              </button>
            ))}
          </div>
        </div>
        <Bar data={{
          labels: Object.keys(grouped),
          datasets: [{ label: 'Eggs Collected', data: Object.values(grouped), backgroundColor: '#16a34a' }]
        }} />
      </div>

      <div className="card">
        <div className="card-title">Historical Egg Production Logs</div>
        <table>
          <thead>
            <tr><th>Date</th><th>Eggs Collected</th><th>Damaged</th><th>Notes</th><th>Source</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id}>
                <td>{r.production_date}</td>
                <td><strong>{r.eggs_collected.toLocaleString()}</strong></td>
                <td>{r.damaged_eggs}</td>
                <td>{r.notes}</td>
                <td>{r.is_sample ? <span className="badge badge-blue">Sample</span> : <span className="badge badge-green">Live</span>}</td>
                <td style={{ display: 'flex', gap: '6px' }}>
                  <button className="btn btn-outline" onClick={() => handleEdit(r)}>Edit</button>
                  <button className="btn btn-danger" onClick={() => handleDelete(r.id)}>Delete</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}