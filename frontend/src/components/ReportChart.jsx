import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { errMsg } from '../utils/format';
import { Line, Bar, baseOptions, gradientFill } from './charts';
import { Alert, Loading, Empty, Tabs } from './ui';

const PERIODS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' }
];

/** Period report (table + chart) for any /report endpoint returning { period, rows }. */
export default function ReportChart({ title, url, periods = PERIODS, valueKey, valueLabel, tableColumns, chart = 'bar', color = '#16a34a', tooltipExtras, refreshKey, children }) {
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
  const labels = rows.map((r) => r.period);
  const values = rows.map((r) => r[valueKey]);
  const chartData = chart === 'line'
    ? { labels, datasets: [{ label: valueLabel, data: values, backgroundColor: gradientFill(color), borderColor: color, fill: true, tension: 0.35 }] }
    // Bar charts: a plain hex colour is all the shared Bar component needs (gradient, rounded tops, glass tooltip)
    : { labels, datasets: [{
        label: valueLabel, data: values, backgroundColor: color,
        pmTitlePrefix: period === 'weekly' ? 'Week of ' : '',
        pmExtras: tooltipExtras ? rows.map((r) => tooltipExtras(r, period)) : undefined
      }] };
  const Chart = chart === 'line' ? Line : Bar;

  return (
    <div className="card" style={{ marginBottom: '1.25rem' }}>
      <div className="card-title"><span>{title}</span><Tabs value={period} onChange={setPeriod} options={periods} /></div>
      <Alert type="error">{error}</Alert>
      {!data && !error ? <Loading /> : data && rows.length === 0 ? <Empty>No data for this report yet.</Empty> : data && (
        <>
          <div className="chart-box tall"><Chart data={chartData} options={chart === 'line' ? baseOptions : undefined} /></div>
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
