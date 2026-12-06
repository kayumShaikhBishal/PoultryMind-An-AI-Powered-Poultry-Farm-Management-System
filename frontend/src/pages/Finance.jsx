// frontend/src/pages/Finance.jsx
import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement } from 'chart.js';
ChartJS.register(ArcElement);

export default function Finance() {
  const [data, setData] = useState({ expenses: [], revenue: [], byCategory: [] });
  const [expForm, setExpForm] = useState({ expense_date: new Date().toISOString().slice(0, 10), category: 'Feed', description: '', amount: '' });
  const [revForm, setRevForm] = useState({ sale_date: new Date().toISOString().slice(0, 10), source: 'Egg Sales', quantity_desc: '', amount: '' });

  const load = () => api.get('/finance').then((res) => setData(res.data));
  useEffect(() => { load(); }, []);

  const addExpense = async (e) => {
    e.preventDefault();
    await api.post('/finance/expenses', expForm);
    setExpForm({ ...expForm, description: '', amount: '' });
    load();
  };

  const addRevenue = async (e) => {
    e.preventDefault();
    await api.post('/finance/revenue', revForm);
    setRevForm({ ...revForm, quantity_desc: '', amount: '' });
    load();
  };

  const totalExp = data.expenses.reduce((s, r) => s + Number(r.amount), 0);
  const totalRev = data.revenue.reduce((s, r) => s + Number(r.amount), 0);

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Farm Expense & Financial Management</h2>

      <div className="grid-4">
        <div className="card"><div className="stat-label">Total Revenue</div><div className="stat-value" style={{ color: '#16a34a' }}>${totalRev.toFixed(2)}</div></div>
        <div className="card"><div className="stat-label">Total Expenses</div><div className="stat-value" style={{ color: '#dc2626' }}>${totalExp.toFixed(2)}</div></div>
        <div className="card"><div className="stat-label">Net Estimated Profit</div><div className="stat-value">${(totalRev - totalExp).toFixed(2)}</div></div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Record Farm Expense</div>
          <form onSubmit={addExpense} className="form-grid">
            <input className="input" type="date" value={expForm.expense_date} onChange={(e) => setExpForm({ ...expForm, expense_date: e.target.value })} required />
            <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })}>
              <option>Feed</option><option>Medicine</option><option>Labor</option><option>Electricity</option><option>Equipment</option><option>Other</option>
            </select>
            <input className="input" placeholder="Description" value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} required />
            <input className="input" type="number" step="0.01" placeholder="Amount ($)" value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} required />
            <button className="btn" type="submit">Add Expense</button>
          </form>
        </div>

        <div className="card">
          <div className="card-title">Record Farm Revenue / Sales</div>
          <form onSubmit={addRevenue} className="form-grid">
            <input className="input" type="date" value={revForm.sale_date} onChange={(e) => setRevForm({ ...revForm, sale_date: e.target.value })} required />
            <select value={revForm.source} onChange={(e) => setRevForm({ ...revForm, source: e.target.value })}>
              <option>Egg Sales</option><option>Bird Sales</option><option>Manure/Byproduct</option><option>Other</option>
            </select>
            <input className="input" placeholder="Quantity / Batch details" value={revForm.quantity_desc} onChange={(e) => setRevForm({ ...revForm, quantity_desc: e.target.value })} required />
            <input className="input" type="number" step="0.01" placeholder="Amount ($)" value={revForm.amount} onChange={(e) => setRevForm({ ...revForm, amount: e.target.value })} required />
            <button className="btn" type="submit">Add Revenue</button>
          </form>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Expense Breakdown by Category</div>
          <div style={{ maxWidth: '300px', margin: '0 auto' }}>
            <Doughnut data={{
              labels: data.byCategory.map((c) => c.category),
              datasets: [{ data: data.byCategory.map((c) => c.total), backgroundColor: ['#16a34a', '#0284c7', '#d97706', '#dc2626', '#7c3aed', '#64748b'] }]
            }} />
          </div>
        </div>

        <div className="card">
          <div className="card-title">Recent Financial Ledger</div>
          <table>
            <thead><tr><th>Date</th><th>Type</th><th>Category / Source</th><th>Amount</th></tr></thead>
            <tbody>
              {data.expenses.slice(0, 5).map((e) => (
                <tr key={`e-${e.id}`}><td>{e.expense_date}</td><td><span className="badge badge-red">Expense</span></td><td>{e.category}: {e.description}</td><td>-${Number(e.amount).toFixed(2)}</td></tr>
              ))}
              {data.revenue.slice(0, 5).map((r) => (
                <tr key={`r-${r.id}`}><td>{r.sale_date}</td><td><span className="badge badge-green">Revenue</span></td><td>{r.source}: {r.quantity_desc}</td><td>+${Number(r.amount).toFixed(2)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}