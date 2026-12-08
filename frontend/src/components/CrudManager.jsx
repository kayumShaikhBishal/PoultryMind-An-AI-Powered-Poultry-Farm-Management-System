import React, { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { errMsg } from '../utils/format';
import { Alert, Loading, Empty } from './ui';

const initialValue = (f) => (typeof f.default === 'function' ? f.default() : f.default ?? (f.type === 'checkbox' ? false : ''));
const blank = (fields) => Object.fromEntries(fields.map((f) => [f.name, initialValue(f)]));

/**
 * Generic list + add/edit/delete manager for a REST resource.
 * fields:  [{ name, label, type, options, required, min, step, default, createOnly }]
 * columns: [{ key, label, render(row) }]
 */
export default function CrudManager({
  title, endpoint, fields, columns, dateField, onChange, refreshKey, rowActions,
  addLabel = 'Add record', emptyText = 'No records yet. Use the form above to add your first one.', itemsKey
}) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [form, setForm] = useState(() => blank(fields));
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [filters, setFilters] = useState({ from: '', to: '' });

  const load = useCallback(async () => {
    try {
      const params = {};
      if (filters.from) params.from = filters.from;
      if (filters.to) params.to = filters.to;
      const { data } = await api.get(endpoint, { params });
      setRows(itemsKey ? data[itemsKey] : data);
      setError('');
    } catch (err) { setError(errMsg(err, 'Could not load records.')); }
    setLoading(false);
  }, [endpoint, filters, itemsKey]);

  useEffect(() => { load(); }, [load, refreshKey]);

  const changed = () => { load(); if (onChange) onChange(); };
  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));
  const reset = () => { setForm(blank(fields)); setEditingId(null); };
  const activeFields = fields.filter((f) => !(editingId && f.createOnly));

  const submit = async (e) => {
    e.preventDefault();
    setSaving(true); setError(''); setNotice('');
    try {
      if (editingId) await api.put(`${endpoint}/${editingId}`, form);
      else await api.post(endpoint, form);
      setNotice(editingId ? 'Changes saved.' : 'Record added.');
      reset(); changed();
    } catch (err) { setError(errMsg(err, 'Could not save the record.')); }
    setSaving(false);
  };

  const startEdit = (row) => {
    setEditingId(row.id); setNotice(''); setError('');
    setForm(Object.fromEntries(fields.map((f) => {
      const v = row[f.name];
      return [f.name, f.type === 'checkbox' ? Boolean(Number(v ?? 0)) : v ?? initialValue(f)];
    })));
    window.scrollTo?.({ top: 0, behavior: 'smooth' });
  };

  const remove = async (row) => {
    if (!window.confirm('Delete this record? This cannot be undone.')) return;
    try {
      await api.delete(`${endpoint}/${row.id}`);
      setNotice('Record deleted.'); changed();
    } catch (err) { setError(errMsg(err, 'Could not delete the record.')); }
  };

  const input = (f) => {
    const id = `${endpoint}-${f.name}`;
    const common = { id, required: f.required !== false && f.type !== 'checkbox', value: form[f.name] ?? '', onChange: (e) => set(f.name, e.target.value) };
    if (f.type === 'select') {
      return (
        <select {...common}>
          {f.options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o)).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      );
    }
    if (f.type === 'checkbox') {
      return <input id={id} type="checkbox" checked={Boolean(form[f.name])} onChange={(e) => set(f.name, e.target.checked)} style={{ width: 'auto' }} />;
    }
    return <input className="input" type={f.type || 'text'} min={f.min} step={f.step} placeholder={f.placeholder} {...common} />;
  };

  return (
    <div className="card" style={{ marginBottom: '1.25rem' }}>
      <div className="card-title">
        <span>{editingId ? `Edit ${title}` : title}</span>
      </div>
      <form onSubmit={submit} aria-label={`${title} form`}>
        <div className="form-grid">
          {activeFields.map((f) => (
            <div key={f.name} className={f.type === 'checkbox' ? 'field field-check' : 'field'}>
              <label htmlFor={`${endpoint}-${f.name}`}>{f.label}</label>
              {input(f)}
            </div>
          ))}
        </div>
        <div className="actions">
          <button className="btn" type="submit" disabled={saving}>{saving ? 'Saving...' : editingId ? 'Save changes' : addLabel}</button>
          {editingId && <button type="button" className="btn btn-outline" onClick={reset}>Cancel edit</button>}
        </div>
      </form>

      <Alert type="error">{error}</Alert>
      <Alert type="success">{notice}</Alert>

      {dateField && (
        <div className="filter-row">
          <div className="field"><label htmlFor={`${endpoint}-from`}>From</label>
            <input id={`${endpoint}-from`} className="input" type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} /></div>
          <div className="field"><label htmlFor={`${endpoint}-to`}>To</label>
            <input id={`${endpoint}-to`} className="input" type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} /></div>
          {(filters.from || filters.to) && <button type="button" className="btn btn-outline" onClick={() => setFilters({ from: '', to: '' })}>Clear filter</button>}
        </div>
      )}

      {loading ? <Loading /> : rows.length === 0 ? <Empty>{filters.from || filters.to ? 'No records in this date range.' : emptyText}</Empty> : (
        <div className="table-wrap">
          <table>
            <thead><tr>{columns.map((c) => <th key={c.key}>{c.label}</th>)}<th>Actions</th></tr></thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  {columns.map((c) => <td key={c.key}>{c.render ? c.render(row) : row[c.key]}</td>)}
                  <td className="row-actions">
                    {rowActions && rowActions(row, changed)}
                    <button type="button" className="btn btn-sm btn-outline" onClick={() => startEdit(row)} aria-label={`Edit record ${row.id}`}>Edit</button>
                    <button type="button" className="btn btn-sm btn-danger" onClick={() => remove(row)} aria-label={`Delete record ${row.id}`}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
