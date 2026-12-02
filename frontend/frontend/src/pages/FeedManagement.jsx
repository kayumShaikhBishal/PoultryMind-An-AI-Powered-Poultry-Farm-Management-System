import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import CrudManager from '../components/CrudManager';
import ReportChart from '../components/ReportChart';
import { Alert, Empty, PageHeader, Stat } from '../components/ui';
import { today, money, num, errMsg } from '../utils/format';

export default function FeedManagement() {
  const [key, setKey] = useState(0);
  const [summary, setSummary] = useState(null);
  const [stock, setStock] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/operations/feed/summary').then((r) => setSummary(r.data)).catch((e) => setError(errMsg(e)));
    api.get('/operations/inventory').then((r) => setStock(r.data.filter((i) => i.category === 'Feed'))).catch(() => {});
  }, [key]);

  const fields = [
    { name: 'consumption_date', label: 'Date', type: 'date', default: today },
    { name: 'feed_type', label: 'Feed type', placeholder: 'e.g. Layer Mash Premium' },
    { name: 'quantity_kg', label: 'Quantity (kg)', type: 'number', min: 0.01, step: 0.01 },
    { name: 'unit_cost', label: 'Cost per kg (Tk)', type: 'number', min: 0, step: 0.01 },
    {
      name: 'inventory_id', label: 'Deduct from inventory (optional)', type: 'select', required: false,
      options: [{ value: '', label: 'Do not deduct' }, ...stock.map((i) => ({ value: i.id, label: `${i.item_name} (${i.quantity} ${i.unit} left)` }))]
    }
  ];
  const columns = [
    { key: 'consumption_date', label: 'Date' },
    { key: 'feed_type', label: 'Feed type' },
    { key: 'quantity_kg', label: 'Quantity (kg)', render: (r) => num(r.quantity_kg) },
    { key: 'unit_cost', label: 'Cost / kg', render: (r) => money(r.unit_cost) },
    { key: 'total_cost', label: 'Feed cost', render: (r) => money(r.total_cost) }
  ];
  return (
    <>
      <PageHeader title="Feed Consumption" subtitle="Track feed types, quantities and cost. Costs shown here are the value of feed used." />
      <Alert type="error">{error}</Alert>
      {summary && (
        <div className="grid-4">
          <Stat label="Total feed used" value={`${num(summary.totals.total_kg)} kg`} />
          <Stat label="Value of feed used" value={money(summary.totals.total_cost)} sub="quantity x cost per kg" />
          <Stat label="Feed types" value={summary.byType.length} />
        </div>
      )}
      <p className="note">Finance totals count feed once, through inventory purchases or expenses you enter. The cost on this page is for analysis only, so it is not added to expenses again.</p>
      <CrudManager title="Feed Records" endpoint="/operations/feed" fields={fields} columns={columns} dateField
        addLabel="Add feed record" onChange={() => setKey((k) => k + 1)} refreshKey={key} />
      {summary && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <div className="card-title">Consumption by feed type</div>
          {summary.byType.length === 0 ? <Empty>No feed records yet.</Empty> : (
            <div className="table-wrap"><table>
              <thead><tr><th>Feed type</th><th>Total (kg)</th><th>Total cost</th><th>Avg cost / kg</th><th>Records</th></tr></thead>
              <tbody>{summary.byType.map((t) => (
                <tr key={t.feed_type}><td>{t.feed_type}</td><td>{num(t.total_kg)}</td><td>{money(t.total_cost)}</td><td>{money(t.avg_cost_per_kg)}</td><td>{t.records}</td></tr>
              ))}</tbody>
            </table></div>
          )}
        </div>
      )}
      <ReportChart title="Consumption trend" url="/operations/feed/report" refreshKey={key} valueKey="total_kg" valueLabel="Feed used (kg)" color="#2f7fd1"
        tooltipExtras={(r) => [{ label: 'Feed cost', value: money(r.total_cost) }]}
        tableColumns={[{ key: 'total_kg', label: 'Feed (kg)', render: (r) => num(r.total_kg) }, { key: 'total_cost', label: 'Feed cost', render: (r) => money(r.total_cost) }]} />
    </>
  );
}
