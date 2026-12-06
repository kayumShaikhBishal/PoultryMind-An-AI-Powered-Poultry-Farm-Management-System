// frontend/src/pages/AIForecast.jsx (Feature 1)
import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { Line } from 'react-chartjs-2';

export default function AIForecast() {
  const [days, setDays] = useState(7);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const runForecast = () => {
    setError('');
    api.get(`/ai/forecast?days=${days}`)
      .then((res) => setResult(res.data))
      .catch((err) => setError(err.response?.data?.error || 'Forecasting error'));
  };

  useEffect(() => { runForecast(); }, [days]);

  const labels = result
    ? [...result.historical.map((h) => h.date), ...result.forecast.map((f) => f.date)]
    : [];

  const histData = result
    ? [...result.historical.map((h) => h.actual_eggs), ...result.forecast.map(() => null)]
    : [];

  const predData = result
    ? [...result.historical.map((_, idx) => idx === result.historical.length - 1 ? result.historical[idx].actual_eggs : null), ...result.forecast.map((f) => f.predicted_eggs)]
    : [];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>AI Egg Production Forecasting</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <label style={{ fontWeight: 600, fontSize: '0.88rem' }}>Forecast Horizon:</label>
          <select style={{ width: '150px' }} value={days} onChange={(e) => setDays(Number(e.target.value))}>
            <option value={7}>Next 7 Days</option>
            <option value={14}>Next 14 Days</option>
            <option value={30}>Next 30 Days</option>
          </select>
        </div>
      </div>

      {error && <div className="card" style={{ borderColor: '#dc2626', color: '#dc2626' }}>{error}</div>}

      {result && (
        <>
          <div className="grid-4">
            <div className="card">
              <div className="stat-label">Predicted Total ({days} Days)</div>
              <div className="stat-value" style={{ color: '#16a34a' }}>{result.summary.total_predicted.toLocaleString()} eggs</div>
            </div>
            <div className="card">
              <div className="stat-label">Projected Daily Average</div>
              <div className="stat-value">{result.summary.daily_average_predicted.toLocaleString()} eggs/day</div>
            </div>
            <div className="card">
              <div className="stat-label">ML Algorithm</div>
              <div style={{ fontWeight: 700, marginTop: '0.5rem', fontSize: '0.92rem' }}>{result.model}</div>
            </div>
          </div>

          <div className="card" style={{ marginBottom: '1.5rem', background: '#f0fdf4', borderColor: '#bbf7d0' }}>
            <div className="card-title" style={{ color: '#166534' }}>Plain-Language AI Explanation</div>
            <p style={{ lineHeight: 1.6, fontSize: '0.93rem' }}>{result.summary.explanation}</p>
          </div>

          <div className="card">
            <div className="card-title">Historical vs. AI-Predicted Egg Production</div>
            <Line data={{
              labels,
              datasets: [
                { label: 'Historical Actual Eggs', data: histData, borderColor: '#0284c7', backgroundColor: '#0284c7', tension: 0.25 },
                { label: 'AI Forecasted Eggs', data: predData, borderColor: '#16a34a', borderDash: [6, 6], backgroundColor: '#16a34a', tension: 0.25 }
              ]
            }} />
          </div>
        </>
      )}
    </div>
  );
}