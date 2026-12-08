import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { errMsg } from '../utils/format';
import { Line, Bar, baseOptions, gradientFill, barGradient } from './charts';
import { Alert, Loading, Empty, Tabs } from './ui';

const PERIODS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' }
];

/** Period report (table + chart) for any /report endpoint returning { period, rows }. */
export default function ReportChart({ title, url, periods = PERIODS, valueKey, valueLabel, tableColumns, chart = 'bar', color = '#16a34a', refreshKey, children }) {
  const [period, setPeriod] = useState(periods[0].value);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let live = true;
    setData(null);
    api.get(url, { params: { period } })
      .then((res) => { if (live) { setData(res.data); setError(''); } })
      .catch((err) => { if (live) setError(errMsg(err, 'Could not load the report.')); });
    return () => { live = false; };
  }, [url, period, refreshKey]);

  const rows = (data?.rows || []).slice(-31);
  const chartData = {
    labels: rows.map((r) => r.period),
    datasets: [{ label: valueLabel, data: rows.map((r) => r[valueKey]), backgroundColor: chart === 'line' ? gradientFill(color) : barGradient(color), borderColor: color, fill: chart === 'line', tension: 0.35 }]
  };
  const Chart = chart === 'line' ? Line : Bar;

  return (
    <div className="card" style={{ marginBottom: '1.25rem' }}>
      <div className="card-title"><span>{title}</span><Tabs value={period} onChange={setPeriod} options={periods} /></div>
      <Alert type="error">{error}</Alert>
      {!data && !error ? <Loading /> : data && rows.length === 0 ? <Empty>No data for this report yet.</Empty> : data && (
        <>
          <div className="chart-box"><Chart data={chartData} options={baseOptions} /></div>
          <div className="table-wrap" style={{ marginTop: '1rem' }}>
            <table>
              <thead><tr><th>Period</th>{tableColumns.map((c) => <th key={c.key}>{c.label}</th>)}</tr></thead>
              <tbody>{[...rows].reverse().map((r) => (
                <tr key={r.period}><td>{r.period}</td>{tableColumns.map((c) => <td key={c.key}>{c.render ? c.render(r) : r[c.key]}</td>)}</tr>
              ))}</tbody>
            </table>
          </div>
          {children && children(data)}
        </>
      )}
    </div>
  );
}
