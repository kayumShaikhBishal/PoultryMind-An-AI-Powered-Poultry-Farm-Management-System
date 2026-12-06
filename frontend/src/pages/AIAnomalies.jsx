// frontend/src/pages/AIAnomalies.jsx (Feature 2)
import React, { useEffect, useState } from 'react';
import api from '../api/axios';

export default function AIAnomalies() {
  const [report, setReport] = useState(null);

  useEffect(() => {
    api.get('/ai/anomalies').then((res) => setReport(res.data));
  }, []);

  if (!report) return <p>Running Scikit-learn Isolation Forest telemetry scan...</p>;

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>AI-Based Farm Anomaly Detection</h2>

      <div className="card" style={{ marginBottom: '1.5rem', background: '#fffbeb', borderColor: '#fde68a' }}>
        <strong style={{ color: '#92400e' }}>Clinical & Scientific Boundary Disclaimer:</strong>
        <p style={{ fontSize: '0.88rem', marginTop: '0.35rem', color: '#78350f' }}>{report.disclaimer}</p>
      </div>

      <div className="card">
        <div className="card-title">
          <span>Detected Operational Anomalies ({report.anomaly_count})</span>
          <span className="badge badge-blue">{report.model}</span>
        </div>

        {report.alerts.length === 0 ? (
          <p>No statistical anomalies detected across recent egg, feed, or mortality records.</p>
        ) : (
          <table>
            <thead>
              <tr><th>Date</th><th>Metric</th><th>Observed</th><th>Baseline Mean</th><th>Z-Score</th><th>Severity</th><th>Operational Insight</th></tr>
            </thead>
            <tbody>
              {report.alerts.map((a, idx) => (
                <tr key={idx}>
                  <td>{a.date}</td>
                  <td><strong>{a.metric_type}</strong></td>
                  <td>{a.observed_value}</td>
                  <td>{a.baseline_mean}</td>
                  <td>{a.z_score}</td>
                  <td><span className={`badge ${a.severity === 'High' ? 'badge-red' : 'badge-amber'}`}>{a.severity}</span></td>
                  <td style={{ maxWidth: '460px', lineHeight: 1.45 }}>{a.summary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}