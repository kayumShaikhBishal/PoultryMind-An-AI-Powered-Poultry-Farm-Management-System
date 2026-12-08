import React, { useEffect, useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';
import { LogoMark } from './Art';
import ThemeToggle from './ThemeToggle';
import {
  LayoutDashboard, Egg, Wheat, AlertTriangle, Package, DollarSign, Bird,
  TrendingUp, ShieldAlert, Calculator, ShieldCheck, LogOut, Bell, UserCircle, Menu
} from 'lucide-react';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState(0);

  useEffect(() => {
    api.get('/dashboard').then((r) => setAlerts(r.data.notifications.length)).catch(() => {});
  }, []);

  const link = (to, Icon, label, color, end) => (
    <NavLink to={to} end={end} className="nav-link" style={{ '--ic': color }} onClick={() => setOpen(false)}><Icon size={18} /> {label}</NavLink>
  );

  return (
    <div className="app-shell">
      <div className={`scrim ${open ? 'show' : ''}`} onClick={() => setOpen(false)} />
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand"><LogoMark size={36} /><span className="brand-name">PoultryMind</span></div>
        <nav aria-label="Main navigation">
          <div className="nav-section">Farm Operations</div>
          {link('/', LayoutDashboard, 'Dashboard', '#7ee2a8', true)}
          {link('/flocks', Bird, 'Flocks', '#ffc46b')}
          {link('/eggs', Egg, 'Egg Production', '#ffd966')}
          {link('/feed', Wheat, 'Feed Consumption', '#8ec5ff')}
          {link('/mortality', AlertTriangle, 'Mortality', '#ff9aa5')}
          {link('/inventory', Package, 'Inventory', '#ffb37a')}
          {link('/finance', DollarSign, 'Expenses & Finance', '#5eead4')}
          <div className="nav-section">AI & Smart Modules</div>
          {link('/ai-forecast', TrendingUp, 'AI Egg Forecasting', '#c4b5fd')}
          {link('/ai-anomalies', ShieldAlert, 'AI Anomaly Detection', '#fda4cf')}
          {link('/feed-optimizer', Calculator, 'Feed Cost Simulator', '#f9a8d4')}
          {link('/biosecurity', ShieldCheck, 'Biosecurity Tracker', '#86efac')}
          <div className="nav-section">Account</div>
          {link('/profile', UserCircle, 'My Profile', '#a5c8ff')}
        </nav>
        <div className="sidebar-foot">
          <button onClick={() => { logout(); navigate('/login'); }} className="btn btn-ghost-light">
            <LogOut size={16} /> Sign out
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="menu-btn" aria-label="Toggle menu" onClick={() => setOpen((o) => !o)}><Menu size={22} /></button>
            <span className="farm-chip">{user?.farm_name}</span>
          </div>
          <div className="topbar-right">
            <ThemeToggle />
            <NavLink to="/" title="Notifications" className="bell" aria-label={`${alerts} notifications`}>
              <Bell size={19} />{alerts > 0 && <span className="bell-count">{alerts}</span>}
            </NavLink>
            <div className="user-meta">
              <strong>{user?.full_name}</strong>
              <span className="muted">{user?.email}</span>
            </div>
            <span className="avatar" aria-hidden="true">{(user?.full_name || '?').trim().charAt(0).toUpperCase()}</span>
          </div>
        </header>
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
