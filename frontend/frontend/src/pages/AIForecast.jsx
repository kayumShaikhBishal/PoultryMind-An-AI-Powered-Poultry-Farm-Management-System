import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { Line, baseOptions } from '../components/charts';
import { Alert, Empty, PageHeader, Stat } from '../components/ui';
import { num, errMsg } from '../utils/format';

export default function AIForecast() {
  const [days, setDays] = useState(7);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [needData, setNeedData] = useState(false);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([]);

  const loadHistory = useCallback(() => {
    api.get('/ai/forecast/history').then((r) => setHistory(r.data)).catch(() => {});
  }, []);
  useEffect(loadHistory, [loadHistory]);

  const run = async (e) => {
    e?.preventDefault();
    setBusy(true); setError(''); setNeedData(false);
    try {
      const { data } = await api.get('/ai/forecast', { params: { days } });
      setResult(data); loadHistory();
    } catch (err) {
      setResult(null);
      if (err.response?.status === 400 && /Insufficient/i.test(err.response.data?.message || '')) setNeedData(true);
      setError(errMsg(err, 'Forecasting failed.'));
    }
    setBusy(false);
  };

  let chart = null;
  if (result) {
    const hist = result.historical.slice(-30);
    const labels = [...hist.map((h) => h.date), ...result.forecast.map((f) => f.date)];
    const pad = (arr, before) => (before ? [...Array(hist.length).fill(null), ...arr] : [...arr, ...Array(result.forecast.length).fill(null)]);
    // Connect the two lines: forecast series starts from the last actual point
    const joinPoint = hist.length ? hist[hist.length - 1].actual_eggs : null;
    chart = {
      labels,
      datasets: [
        { label: 'Actual (recorded)', data: pad(hist.map((h) => h.actual_eggs), false), borderColor: '#1f9d55', backgroundColor: '#1f9d55', tension: 0.25 },
        { label: 'Predicted (model estimate)', data: [...Array(hist.length - 1).fill(null), joinPoint, ...result.forecast.map((f) => f.predicted_eggs)], borderColor: '#d98f0b', backgroundColor: '#d98f0b', borderDash: [6, 4], tension: 0.25 },
        { label: 'Upper range', data: pad(result.forecast.map((f) => f.upper), true), borderColor: 'rgba(217,119,6,0.35)', borderDash: [2, 3], pointRadius: 0, fill: false },
        { label: 'Lower range', data: pad(result.forecast.map((f) => f.lower), true), borderColor: 'rgba(217,119,6,0.35)', borderDash: [2, 3], pointRadius: 0, fill: false }
      ]
    };
  }

  return (
    <>
      <PageHeader title="AI Egg Production Forecasting" subtitle="A regression model trained on your own daily egg records." />
      <form className="card" onSubmit={run} style={{ marginBottom: '1.25rem' }} aria-label="Forecast form">
        <div className="form-grid">
          <div className="field"><label htmlFor="fc-days">Forecast period (days, 1 to 60)</label>
            <input id="fc-days" className="input" type="number" min="1" max="60" step="1" required value={days} onChange={(e) => setDays(e.target.value)} /></div>
          <div className="field"><label>Quick pick</label>
            <div className="actions">{[7, 14, 30].map((d) => <button key={d} type="button" className="btn btn-sm btn-outline" onClick={() => setDays(d)}>{d} days</button>)}</div></div>
        </div>
        <button className="btn" type="submit" disabled={busy}>{busy ? 'Training model...' : 'Generate forecast'}</button>
      </form>

      {needData ? (
        <div className="card"><Alert type="warning">{error}</Alert>
          <p style={{ marginTop: '0.75rem' }}>The model needs a few days of history before it can learn a trend. <Link to="/eggs">Add egg production records</Link> and come back.</p></div>
      ) : <Alert type="error">{error}</Alert>}

      {result && (
        <>
          <div className="grid-4">
            <Stat label="Predicted total" value={num(result.summary.total_predicted)} sub={`over the next ${result.forecast.length} days`} />
            <Stat label="Predicted daily average" value={num(result.summary.daily_average_predicted)} sub={`recorded average: ${num(result.summary.daily_average_actual)}`} />
            <Stat label="Model confidence" value={result.confidence} sub={`${result.metrics.records_used} days of data`} />
            <Stat label="Back-test error" value={result.metrics.backtest_mape_pct === null ? 'n/a' : `${result.metrics.backtest_mape_pct}%`} sub={result.metrics.backtest_mape_pct === null ? 'needs 10+ days' : 'average error on recent days'} />
          </div>
          {result.warnings.map((w) => <Alert key={w} type="warning">{w}</Alert>)}
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div className="card-title">Actual vs predicted production</div>
            <div className="chart-box tall"><Line data={chart} options={baseOptions} /></div>
            <p className="note">Solid green = recorded eggs. Dashed amber = model prediction, with an approximate 95% range. {result.model}.</p>
          </div>
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div className="card-title">How to read this</div>
            <p>{result.summary.explanation}</p>
          </div>
          <div className="card" style={{ marginBottom: '1.25rem' }}>
            <div className="card-title">Predicted values</div>
            <div className="table-wrap"><table>
              <thead><tr><th>Date</th><th>Predicted eggs</th><th>Likely range</th></tr></thead>
              <tbody>{result.forecast.map((f) => <tr key={f.date}><td>{f.date}</td><td>{num(f.predicted_eggs)}</td><td>{num(f.lower)} to {num(f.upper)}</td></tr>)}</tbody>
            </table></div>
          </div>
        </>
      )}

      <div className="card">
        <div className="card-title">Forecast history</div>
        {history.length === 0 ? <Empty>No forecasts generated yet.</Empty> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Generated</th><th>Period</th><th>Predicted total</th><th>Model</th></tr></thead>
            <tbody>{history.map((h) => <tr key={h.id}><td>{h.generated_at}</td><td>{h.horizon_days} days</td><td>{num(h.predicted_total)}</td><td>{h.model_used}</td></tr>)}</tbody>
          </table></div>
        )}
      </div>
    </>
  );
}
