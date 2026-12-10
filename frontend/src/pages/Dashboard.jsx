import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { Bird, Egg, Wheat, AlertTriangle, Package, ShoppingCart, Banknote, TrendingUp } from 'lucide-react';
import { Line, Bar, Doughnut, baseOptions, doughnutOptions, COLORS, REVENUE_COLORS, gradientFill, barGradient } from '../components/charts';
import { Mascot } from '../components/Art';
import { useAuth } from '../context/AuthContext';
import { Alert, Empty, Loading, Stat } from '../components/ui';
import { money, num, errMsg } from '../utils/format';

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};
const levelBadge = { danger: 'badge-red', warning: 'badge-amber', info: 'badge-blue' };

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const { user } = useAuth();

  useEffect(() => {
    api.get('/dashboard').then((r) => setData(r.data)).catch((e) => setError(errMsg(e, 'Could not load the dashboard.')));
  }, []);

  if (error) return <Alert type="error">{error}</Alert>;
  if (!data) return <Loading text="Loading farm data..." />;
  const { kpis, charts, activities, notifications } = data;
  const trendOpts = { ...baseOptions, plugins: { legend: { display: false } } };

  return (
    <>
      <section className="welcome">
        <div>
          <p className="welcome-greet">{greeting()}, {(user?.full_name || '').split(' ')[0]}</p>
          <h1>Farm Dashboard</h1>
          <p className="muted">{notifications.length > 0
            ? `${notifications.length} ${notifications.length === 1 ? 'item needs' : 'items need'} your attention. Live figures from your farm records are below.`
            : 'Everything looks on track. Live figures from your farm records are below.'}</p>
        </div>
        <Mascot size={190} />
      </section>
      <div className="grid-4">
        <Stat icon={Bird} color="green" label="Total birds" value={num(kpis.total_birds)} sub="active flocks" />
        <Stat icon={Egg} color="yolk" label="Latest daily eggs" value={num(kpis.daily_eggs)} sub={kpis.daily_eggs_date ? `on ${kpis.daily_eggs_date}` : 'no records yet'} />
        <Stat icon={Wheat} color="blue" label="Total feed used" value={`${num(kpis.total_feed_kg)} kg`} />
        <Stat icon={AlertTriangle} color="red" label="Latest daily mortality" value={num(kpis.daily_mortality)} sub={kpis.daily_mortality_date ? `on ${kpis.daily_mortality_date}` : 'no records yet'} />
        <Stat icon={Package} color="amber" label="Low-stock items" value={kpis.low_stock_items} tone={kpis.low_stock_items > 0 ? 'bad' : undefined} sub="inventory at or below threshold" />
        <Stat icon={ShoppingCart} color="purple" label="Total expenses" value={money(kpis.total_expenses)} />
        <Stat icon={Banknote} color="teal" label="Total revenue" value={money(kpis.total_revenue)} />
        <Stat icon={TrendingUp} color="green" label="Estimated profit" value={money(kpis.estimated_profit)} sub="revenue - expenses" tone={kpis.estimated_profit < 0 ? 'bad' : undefined} />
      </div>

      <div className="grid-2">
        <div className="card"><div className="card-title">Egg production (last 14 days)</div>
          {charts.eggTrend.length === 0 ? <Empty>No egg records yet.</Empty> : (
            <div className="chart-box"><Line options={trendOpts} data={{ labels: charts.eggTrend.map((r) => r.production_date), datasets: [{ label: 'Eggs', data: charts.eggTrend.map((r) => r.eggs_collected), borderColor: '#22c55e', backgroundColor: gradientFill('#22c55e'), fill: true, tension: 0.35, pointBackgroundColor: '#22c55e' }] }} /></div>)}</div>
        <div className="card"><div className="card-title">Feed consumption (last 14 days)</div>
          {charts.feedTrend.length === 0 ? <Empty>No feed records yet.</Empty> : (
            <div className="chart-box"><Bar options={trendOpts} data={{ labels: charts.feedTrend.map((r) => r.consumption_date), datasets: [{ label: 'kg', data: charts.feedTrend.map((r) => r.quantity_kg), backgroundColor: barGradient('#3b82f6') }] }} /></div>)}</div>
      </div>

      <div className="grid-3">
        <div className="card"><div className="card-title">Mortality (last 14 days with losses)</div>
          {charts.mortalityTrend.length === 0 ? <Empty>No mortality recorded.</Empty> : (
            <div className="chart-box"><Bar options={trendOpts} data={{ labels: charts.mortalityTrend.map((r) => r.mortality_date), datasets: [{ label: 'Birds', data: charts.mortalityTrend.map((r) => r.quantity), backgroundColor: barGradient('#f43f5e') }] }} /></div>)}</div>
        <div className="card"><div className="card-title">Expenses by category</div>
          {charts.expenseByCategory.length === 0 ? <Empty>No expenses yet.</Empty> : (
            <div className="chart-box"><Doughnut options={doughnutOptions} data={{ labels: charts.expenseByCategory.map((r) => r.category), datasets: [{ data: charts.expenseByCategory.map((r) => r.total), backgroundColor: COLORS }] }} /></div>)}</div>
        <div className="card"><div className="card-title">Revenue by source</div>
          {charts.revenueBySource.length === 0 ? <Empty>No revenue yet.</Empty> : (
            <div className="chart-box"><Doughnut options={doughnutOptions} data={{ labels: charts.revenueBySource.map((r) => r.source), datasets: [{ data: charts.revenueBySource.map((r) => r.total), backgroundColor: REVENUE_COLORS }] }} /></div>)}</div>
      </div>

      <div className="grid-2">
        <div className="card"><div className="card-title">Notifications &amp; alerts</div>
          {notifications.length === 0 ? <Empty>All clear. Nothing needs attention right now.</Empty> : (
            <ul className="list">{notifications.map((n, i) => (
              <li key={i}><span className={`badge ${levelBadge[n.level]}`}>{n.type}</span> <Link to={n.link}>{n.message}</Link></li>
            ))}</ul>)}</div>
        <div className="card"><div className="card-title">Recent activity</div>
          {activities.length === 0 ? <Empty>No activity yet. Start by adding egg or feed records.</Empty> : (
            <ul className="list">{activities.map((a, i) => (
              <li key={i}><span className="badge badge-green">{a.type}</span> {a.text} <span className="muted">({a.date})</span></li>
            ))}</ul>)}</div>
      </div>
    </>
  );
}
