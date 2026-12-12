import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import CrudManager from '../components/CrudManager';
import { Bar, Doughnut, doughnutOptions, COLORS, REVENUE_COLORS } from '../components/charts';
import { Alert, Empty, PageHeader, Stat, Tabs, Loading } from '../components/ui';
import { today, money, errMsg } from '../utils/format';

export default function Finance() {
  const [key, setKey] = useState(0);
  const [summary, setSummary] = useState(null);
  const [period, setPeriod] = useState('monthly');
  const [report, setReport] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/finance').then((r) => { setSummary(r.data); setError(''); }).catch((e) => setError(errMsg(e)));
  }, [key]);
  useEffect(() => {
    api.get('/finance/report', { params: { period } }).then((r) => setReport(r.data)).catch(() => {});
  }, [key, period]);

  const expFields = [
    { name: 'expense_date', label: 'Date', type: 'date', default: today },
    { name: 'category', label: 'Category', type: 'select', options: ['Feed', 'Medicine', 'Labor', 'Electricity', 'Equipment', 'Other'], default: 'Feed' },
    { name: 'description', label: 'Description', placeholder: 'e.g. Weekly wages' },
    { name: 'amount', label: 'Amount (Tk)', type: 'number', min: 0, step: 0.01 }
  ];
  const revFields = [
    { name: 'sale_date', label: 'Date', type: 'date', default: today },
    { name: 'source', label: 'Source', type: 'select', options: ['Egg Sales', 'Bird Sales', 'Manure/Byproduct', 'Other'], default: 'Egg Sales' },
    { name: 'quantity_desc', label: 'Details (optional)', required: false, placeholder: 'e.g. 450 trays' },
    { name: 'amount', label: 'Amount (Tk)', type: 'number', min: 0, step: 0.01 }
  ];
  const t = summary?.totals;
  const trend = {
    labels: (report?.rows || []).map((r) => r.period),
    datasets: [
      { label: 'Revenue', data: (report?.rows || []).map((r) => r.revenue), backgroundColor: '#1f9d55', pmFormat: 'money' },
      { label: 'Expenses', data: (report?.rows || []).map((r) => r.expenses), backgroundColor: '#e5484d', pmFormat: 'money' },
      { label: 'Profit', data: (report?.rows || []).map((r) => r.profit), backgroundColor: '#2f7fd1', pmFormat: 'money' }
    ]
  };
  const rev = {
    labels: (summary?.bySource || []).map((c) => c.source),
    datasets: [{ data: (summary?.bySource || []).map((c) => c.total), backgroundColor: REVENUE_COLORS }]
  };
  const cat = {
    labels: (summary?.byCategory || []).map((c) => c.category),
    datasets: [{ data: (summary?.byCategory || []).map((c) => c.total), backgroundColor: COLORS }]
  };

  return (
    <>
      <PageHeader title="Expenses & Finance" subtitle="Record spending and sales; profit is calculated for you." />
      <Alert type="error">{error}</Alert>
      {t && (
        <div className="grid-4">
          <Stat label="Total revenue" value={money(t.revenue)} />
          <Stat label="Total expenses" value={money(t.expenses)} />
          <Stat label="Estimated profit" value={money(t.profit)} sub="revenue - expenses" tone={t.profit < 0 ? 'bad' : undefined} />
        </div>
      )}
      <p className="note">Expenses and revenue are each counted once. Inventory purchases appear here as expenses; feed-use cost on the Feed page is not added again.</p>
      <CrudManager title="Expense" endpoint="/finance/expenses" fields={expFields} dateField addLabel="Add expense"
        onChange={() => setKey((k) => k + 1)}
        columns={[{ key: 'expense_date', label: 'Date' }, { key: 'category', label: 'Category' }, { key: 'description', label: 'Description' }, { key: 'amount', label: 'Amount', render: (r) => money(r.amount) }]} />
      <CrudManager title="Revenue" endpoint="/finance/revenue" fields={revFields} dateField addLabel="Add revenue"
        onChange={() => setKey((k) => k + 1)}
        columns={[{ key: 'sale_date', label: 'Date' }, { key: 'source', label: 'Source' }, { key: 'quantity_desc', label: 'Details' }, { key: 'amount', label: 'Amount', render: (r) => money(r.amount) }]} />
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div>
          <div className="card-title"><span>Revenue vs expenses</span>
            <Tabs value={period} onChange={setPeriod} options={[{ value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }]} /></div>
          {!report ? <Loading /> : report.rows.length === 0 ? <Empty>No financial data yet.</Empty> : <div className="chart-box"><Bar data={trend} /></div>}
          {report && report.rows.length > 0 && (
            <div className="table-wrap" style={{ marginTop: '1rem' }}><table>
              <thead><tr><th>Period</th><th>Revenue</th><th>Expenses</th><th>Profit</th><th>Margin</th></tr></thead>
              <tbody>{[...report.rows].reverse().map((r) => (
                <tr key={r.period}><td>{r.period}</td><td>{money(r.revenue)}</td><td>{money(r.expenses)}</td><td>{money(r.profit)}</td><td>{r.margin_pct === null ? '-' : `${r.margin_pct}%`}</td></tr>
              ))}</tbody>
            </table></div>
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Expenses by category</div>
          {!summary || summary.byCategory.length === 0 ? <Empty>No expenses yet.</Empty> : <div className="chart-box"><Doughnut data={cat} options={doughnutOptions} /></div>}
        </div>
        <div className="card">
          <div className="card-title">Revenue by source</div>
          {!summary || summary.bySource.length === 0 ? <Empty>No revenue yet.</Empty> : <div className="chart-box"><Doughnut data={rev} options={doughnutOptions} /></div>}
        </div>
      </div>
    </>
  );
}
