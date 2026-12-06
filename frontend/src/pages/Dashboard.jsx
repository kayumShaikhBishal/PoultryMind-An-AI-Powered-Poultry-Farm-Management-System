import React, { useEffect, useState } from 'react';
import api from '../api/axios';
import { Line, Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Title, Tooltip, Legend);

export default function Dashboard() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get('/dashboard').then((res) => setData(res.data));
  }, []);

  if (!data) return <p>Loading farm telemetry...</p>;
  const { kpis, charts, alerts } = data;

  const eggChartData = {
    labels: charts.eggTrend.map((r) => r.production_date),
    datasets: [{
      label: 'Daily Eggs Collected',
      data: charts.eggTrend.map((r) => r.eggs_collected),
      borderColor: '#16a34a',
      backgroundColor: 'rgba(22, 163, 74, 0.15)',
      tension: 0.3,
      fill: true
    }]
  };

  const feedChartData = {
    labels: charts.feedTrend.map((r) => r.consumption_date),
    datasets: [{
      label: 'Feed Consumed (kg)',
      data: charts.feedTrend.map((r) => r.quantity_kg),
      backgroundColor: '#0284c7'
    }]
  };

  return (
    <div>
      <h2 style={{ marginBottom: '1rem' }}>Farm Overview Dashboard</h2>

      <div className="grid-4">
        <div className="card">
          <div className="stat-label">Active Poultry Birds</div>
          <div className="stat-value">{kpis.total_birds.toLocaleString()}</div>
          <div className="stat-sub">Across active layer sheds</div>
        </div>
        <div className="card">
          <div className="stat-label">Latest Daily Eggs</div>
          <div className="stat-value">{kpis.daily_eggs.toLocaleString()}</div>
          <div className="stat-sub">Laying efficiency: {kpis.total_birds ? ((kpis.daily_eggs / kpis.total_birds) * 100).toFixed(1) : 0}%</div>
        </div>
        <div className="card">
          <div className="stat-label">Total Feed Logged</div>
          <div className="stat-value">{kpis.total_feed_kg.toLocaleString()} kg</div>
          <div className="stat-sub">Low-stock alerts: {kpis.low_stock_items} items</div>
        </div>
        <div className="card">
          <div className="stat-label">Latest Daily Mortality</div>
          <div className="stat-value">{kpis.daily_mortality} birds</div>
          <div className="stat-sub">Monitored by AI Anomaly Engine</div>
        </div>
        <div className="card">
          <div className="stat-label">Total Farm Expenses</div>
          <div className="stat-value">${kpis.total_expenses.toLocaleString()}</div>
        </div>
        <div className="card">
          <div className="stat-label">Total Revenue</div>
          <div className="stat-value">${kpis.total_revenue.toLocaleString()}</div>
        </div>
        <div className="card">
          <div className="stat-label">Estimated Net Profit</div>
          <div className="stat-value" style={{ color: kpis.estimated_profit >= 0 ? '#16a34a' : '#dc2626' }}>
            ${kpis.estimated_profit.toLocaleString()}
          </div>
        </div>
      </div>

      <div className="grid-2">
        <div className="card">
          <div className="card-title">Egg Production Trend (14 Days)</div>
          <Line data={eggChartData} />
        </div>
        <div className="card">
          <div className="card-title">Daily Feed Consumption (kg)</div>
          <Bar data={feedChartData} />
        </div>
      </div>

      <div className="card">
        <div className="card-title">Actionable Biosecurity & Compliance Reminders</div>
        <table>
          <thead>
            <tr><th>Task</th><th>Category</th><th>Due Date</th><th>Status</th></tr>
          </thead>
          <tbody>
            {alerts.map((a) => (
              <tr key={a.id}>
                <td>{a.task_title}</td>
                <td>{a.category}</td>
                <td>{a.due_date}</td>
                <td><span className={`badge ${a.status === 'Missed' ? 'badge-red' : 'badge-amber'}`}>{a.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}