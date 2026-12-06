import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Egg, Wheat, AlertTriangle, Package, DollarSign,
  TrendingUp, ShieldAlert, Calculator, ShieldCheck, LogOut, Bell, Sprout
} from 'lucide-react';

export default function Layout() {
  const { user, logout } = useAuth();

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <Sprout size={26} color="#16a34a" />
          <span>PoultryMind</span>
        </div>

        <div className="nav-section">Farm Operations</div>
        <NavLink to="/" end className="nav-link"><LayoutDashboard size={17} /> Dashboard</NavLink>
        <NavLink to="/eggs" className="nav-link"><Egg size={17} /> Egg Production</NavLink>
        <NavLink to="/feed" className="nav-link"><Wheat size={17} /> Feed Consumption</NavLink>
        <NavLink to="/mortality" className="nav-link"><AlertTriangle size={17} /> Mortality</NavLink>
        <NavLink to="/inventory" className="nav-link"><Package size={17} /> Inventory</NavLink>
        <NavLink to="/finance" className="nav-link"><DollarSign size={17} /> Expenses & Finance</NavLink>

        <div className="nav-section">AI & Smart Modules</div>
        <NavLink to="/ai-forecast" className="nav-link"><TrendingUp size={17} /> AI Egg Forecasting</NavLink>
        <NavLink to="/ai-anomalies" className="nav-link"><ShieldAlert size={17} /> AI Anomaly Detection</NavLink>
        <NavLink to="/feed-optimizer" className="nav-link"><Calculator size={17} /> Feed Cost Simulator</NavLink>
        <NavLink to="/biosecurity" className="nav-link"><ShieldCheck size={17} /> Biosecurity Tracker</NavLink>

        <div style={{ marginTop: 'auto', paddingTop: '1rem', borderTop: '1px solid var(--border)' }}>
          <button onClick={logout} className="btn btn-outline" style={{ width: '100%', justifyContent: 'center' }}>
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div>
            <strong>{user?.farm_name}</strong>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginLeft: '10px' }}>
              CSE 327 AgriTech Suite
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <NavLink to="/ai-anomalies" title="View AI Alerts" style={{ color: '#334155', display: 'flex' }}>
              <Bell size={19} />
            </NavLink>
            <div style={{ textAlign: 'right', fontSize: '0.84rem' }}>
              <div style={{ fontWeight: 700 }}>{user?.full_name}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{user?.email}</div>
            </div>
          </div>
        </header>

        <main className="content">
          <div className="demo-banner">
            <span>
              <strong>Demonstration Mode Active:</strong> Pre-loaded with realistic sample farm records labeled <code>Sample</code>. Adding new entries dynamically updates charts and AI models.
            </span>
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  );
}