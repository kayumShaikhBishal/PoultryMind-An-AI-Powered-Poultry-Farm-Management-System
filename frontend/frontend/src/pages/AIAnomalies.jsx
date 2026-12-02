import React, { useCallback, useEffect, useState } from 'react';
import api from '../api/axios';
import { Alert, Empty, Loading, PageHeader, Tabs } from '../components/ui';
import { errMsg } from '../utils/format';

const sev = { High: 'badge-red', Medium: 'badge-amber', Low: 'badge-blue' };

export default function AIAnomalies() {
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);
  const [filter, setFilter] = useState('open');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const loadHistory = useCallback(() => {
    api.get('/ai/anomalies/history').then((r) => setHistory(r.data)).catch((e) => setError(errMsg(e)));
  }, []);

  const run = useCallback(async () => {
    setBusy(true); setError('');
    try {
      const { data } = await api.get('/ai/anomalies');
      setReport(data);
    } catch (err) { setError(errMsg(err, 'Anomaly detection failed.')); }
    loadHistory();
    setBusy(false);
  }, [loadHistory]);
  useEffect(() => { run(); }, [run]);

  const toggle = async (a) => {
    try {
      await api.patch(`/ai/anomalies/${a.id}/resolve`, { resolved: !a.is_resolved });
      loadHistory();
    } catch (err) { setError(errMsg(err)); }
  };
  const shown = history.filter((a) => (filter === 'all' ? true : filter === 'open' ? !a.is_resolved : Boolean(a.is_resolved)));

  return (
    <>
      <PageHeader title="AI Anomaly Detection" subtitle="Early warnings for unusual egg production, feed use and mortality.">
        <button className="btn" onClick={run} disabled={busy}>{busy ? 'Analysing...' : 'Run detection again'}</button>
      </PageHeader>
      <Alert type="error">{error}</Alert>
      {report && <Alert type="warning">{report.disclaimer}</Alert>}
      {!report && !error && <Loading text="Analysing your farm records..." />}
      {report && (
        <div className="card" style={{ marginBottom: '1.25rem' }}>
          <div className="card-title"><span>Latest scan</span><span className="muted">{report.model}</span></div>
          {report.notes.map((n) => <p key={n} className="note">{n}</p>)}
          {report.alerts.length === 0 ? <Empty>No unusual patterns found in the data analysed.</Empty> : (
            <div className="alert-list">
              {report.alerts.map((a) => (
                <div key={`${a.date}-${a.metric_type}`} className="alert-item">
                  <div className="alert-head">
                    <strong>{a.metric_type}</strong>
                    <span className={`badge ${sev[a.severity] || 'badge-blue'}`}>{a.severity}</span>
                    <span className="muted">{a.date}</span>
                  </div>
                  <p>{a.summary}</p>
                  <p className="muted">Observed {a.observed_value} vs average {a.baseline_mean} (z-score {a.z_score})</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
      <div className="card">
        <div className="card-title"><span>Alert history</span>
          <Tabs value={filter} onChange={setFilter} options={[{ value: 'open', label: 'Open' }, { value: 'resolved', label: 'Resolved' }, { value: 'all', label: 'All' }]} /></div>
        {shown.length === 0 ? <Empty>No alerts in this view.</Empty> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Date</th><th>Metric</th><th>Severity</th><th>Explanation</th><th>Status</th><th>Action</th></tr></thead>
            <tbody>{shown.map((a) => (
              <tr key={a.id}><td>{a.detected_date}</td><td>{a.metric_type}</td>
                <td><span className={`badge ${sev[a.severity]}`}>{a.severity}</span></td>
                <td style={{ maxWidth: 420 }}>{a.summary}</td>
                <td><span className={`badge ${a.is_resolved ? 'badge-green' : 'badge-amber'}`}>{a.is_resolved ? 'Resolved' : 'Open'}</span></td>
                <td><button className="btn btn-sm btn-outline" onClick={() => toggle(a)}>{a.is_resolved ? 'Reopen' : 'Mark resolved'}</button></td></tr>
            ))}</tbody>
          </table></div>
        )}
      </div>
    </>
  );
}
