import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import CrudManager from '../components/CrudManager';
import { Alert, Empty, PageHeader } from '../components/ui';
import { today, money, num, errMsg } from '../utils/format';

export default function Inventory() {
  const [key, setKey] = useState(0);
  const [history, setHistory] = useState([]);
  const [restock, setRestock] = useState(null);
  const [msg, setMsg] = useState({ type: '', text: '' });

  useEffect(() => {
    api.get('/operations/inventory/purchases').then((r) => setHistory(r.data)).catch(() => {});
  }, [key]);

  const fields = [
    { name: 'item_name', label: 'Item name', placeholder: 'e.g. Layer Mash 50kg bags' },
    { name: 'category', label: 'Category', type: 'select', options: ['Feed', 'Medicine', 'Vaccine', 'Supplies'], default: 'Feed' },
    { name: 'quantity', label: 'Stock quantity', type: 'number', min: 0, step: 0.01 },
    { name: 'unit', label: 'Unit', placeholder: 'kg, vials, liters...' },
    { name: 'reorder_threshold', label: 'Low-stock threshold', type: 'number', min: 0, step: 0.01, default: 10 },
    { name: 'purchase_price', label: 'Total purchase price (Tk)', type: 'number', min: 0, step: 0.01, default: 0, createOnly: true },
    { name: 'purchase_date', label: 'Purchase date', type: 'date', default: today, createOnly: true },
    { name: 'record_expense', label: 'Also record as an expense', type: 'checkbox', default: true, createOnly: true }
  ];
  const columns = [
    { key: 'item_name', label: 'Item' }, { key: 'category', label: 'Category' },
    { key: 'quantity', label: 'In stock', render: (r) => `${num(r.quantity)} ${r.unit}` },
    { key: 'reorder_threshold', label: 'Threshold' },
    { key: 'status', label: 'Status', render: (r) => <span className={`badge ${r.is_low_stock ? 'badge-red' : 'badge-green'}`}>{r.is_low_stock ? 'Low stock' : 'OK'}</span> }
  ];

  const submitRestock = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post(`/operations/inventory/${restock.item.id}/restock`, restock.form);
      setMsg({ type: 'success', text: `Restocked. New stock: ${data.new_quantity} ${restock.item.unit}.` });
      setRestock(null); setKey((k) => k + 1);
    } catch (err) { setMsg({ type: 'error', text: errMsg(err, 'Could not restock.') }); }
  };
  const setF = (k, v) => setRestock((r) => ({ ...r, form: { ...r.form, [k]: v } }));

  return (
    <>
      <PageHeader title="Inventory" subtitle="Feed, medicines, vaccines and supplies. Purchases are logged and can create the matching expense automatically." />
      <p className="note">Each purchase creates one expense, so spending is counted once in your finances. Untick "Also record as an expense" if you have already entered it there.</p>
      <Alert type={msg.type || 'error'}>{msg.text}</Alert>
      {restock && (
        <form className="card" style={{ marginBottom: '1.25rem' }} onSubmit={submitRestock} aria-label="Restock form">
          <div className="card-title">Restock: {restock.item.item_name}</div>
          <div className="form-grid">
            <div className="field"><label htmlFor="rs-qty">Quantity added ({restock.item.unit})</label>
              <input id="rs-qty" className="input" type="number" min="0.01" step="0.01" required value={restock.form.quantity} onChange={(e) => setF('quantity', e.target.value)} /></div>
            <div className="field"><label htmlFor="rs-price">Total price (Tk)</label>
              <input id="rs-price" className="input" type="number" min="0" step="0.01" required value={restock.form.total_price} onChange={(e) => setF('total_price', e.target.value)} /></div>
            <div className="field"><label htmlFor="rs-date">Purchase date</label>
              <input id="rs-date" className="input" type="date" required value={restock.form.purchase_date} onChange={(e) => setF('purchase_date', e.target.value)} /></div>
            <div className="field field-check"><label htmlFor="rs-exp">Also record as an expense</label>
              <input id="rs-exp" type="checkbox" checked={restock.form.record_expense} onChange={(e) => setF('record_expense', e.target.checked)} style={{ width: 'auto' }} /></div>
          </div>
          <div className="actions"><button className="btn" type="submit">Confirm restock</button>
            <button className="btn btn-outline" type="button" onClick={() => setRestock(null)}>Cancel</button></div>
        </form>
      )}
      <CrudManager title="Inventory Item" endpoint="/operations/inventory" fields={fields} columns={columns} addLabel="Add item"
        refreshKey={key} onChange={() => setKey((k) => k + 1)}
        rowActions={(row) => (
          <button type="button" className="btn btn-sm" onClick={() => setRestock({ item: row, form: { quantity: '', total_price: '', purchase_date: today(), record_expense: true } })}>Restock</button>
        )} />
      <div className="card">
        <div className="card-title">Purchase history</div>
        {history.length === 0 ? <Empty>No purchases recorded yet.</Empty> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Date</th><th>Item</th><th>Quantity</th><th>Unit price</th><th>Total</th><th>Expense</th></tr></thead>
            <tbody>{history.map((p) => (
              <tr key={p.id}><td>{p.purchase_date}</td><td>{p.item_name}</td><td>{num(p.quantity)} {p.unit}</td>
                <td>{money(p.unit_price)}</td><td>{money(p.total_cost)}</td>
                <td>{p.expense_id ? <span className="badge badge-blue">Recorded</span> : <span className="badge badge-amber">Not recorded</span>}</td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </>
  );
}
