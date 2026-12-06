// frontend/src/pages/Inventory.jsx
import React, { useEffect, useState } from 'react';
import api from '../api/axios';

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({
    item_name: '', category: 'Feed', quantity: '', unit: 'kg', reorder_threshold: 50, purchase_price: '', purchase_date: new Date().toISOString().slice(0, 10)
  });

  const load = () => api.get('/operations/inventory').then((res) => setItems(res.data));
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/operations/inventory', form);
    setForm({ ...form, item_name: '', quantity: '', purchase_price: '' });
    load();
  };

  const adjustStock = async (id, currentQty, delta) => {
    await api.put(`/operations/inventory/${id}`, { quantity: Math.max(0, Number(currentQty) + delta) });
    load();
  };

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Farm Inventory & Low-Stock Monitor</h2>
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div className="card-title">Add New Inventory Item</div>
        <form onSubmit={handleSubmit} className="form-grid">
          <input className="input" placeholder="Item Name" value={form.item_name} onChange={(e) => setForm({ ...form, item_name: e.target.value })} required />
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
            <option>Feed</option><option>Medicine</option><option>Vaccine</option><option>Supplies</option>
          </select>
          <input className="input" type="number" step="0.1" placeholder="Stock Quantity" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} required />
          <input className="input" placeholder="Unit (kg, vials, packs)" value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} required />
          <input className="input" type="number" placeholder="Low-Stock Threshold" value={form.reorder_threshold} onChange={(e) => setForm({ ...form, reorder_threshold: e.target.value })} required />
          <input className="input" type="number" step="0.01" placeholder="Purchase Price ($)" value={form.purchase_price} onChange={(e) => setForm({ ...form, purchase_price: e.target.value })} required />
          <input className="input" type="date" value={form.purchase_date} onChange={(e) => setForm({ ...form, purchase_date: e.target.value })} required />
          <button className="btn" type="submit">Add Item</button>
        </form>
      </div>

      <div className="card">
        <div className="card-title">Current Stock Status</div>
        <table>
          <thead><tr><th>Item</th><th>Category</th><th>In Stock</th><th>Reorder Level</th><th>Purchase Price</th><th>Status</th><th>Quick Adjust</th></tr></thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td><strong>{item.item_name}</strong></td>
                <td>{item.category}</td>
                <td>{item.quantity} {item.unit}</td>
                <td>{item.reorder_threshold} {item.unit}</td>
                <td>${Number(item.purchase_price).toFixed(2)}</td>
                <td>
                  {item.is_low_stock
                    ? <span className="badge badge-red">Low Stock Alert</span>
                    : <span className="badge badge-green">Adequate</span>}
                </td>
                <td style={{ display: 'flex', gap: '6px' }}>
                  <button className="btn btn-outline" onClick={() => adjustStock(item.id, item.quantity, -10)}>-10</button>
                  <button className="btn btn-outline" onClick={() => adjustStock(item.id, item.quantity, 10)}>+10</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}