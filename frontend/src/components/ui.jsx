import React from 'react';
import { useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Egg, Wheat, AlertTriangle, Package, DollarSign, Bird, TrendingUp, ShieldAlert, Calculator, ShieldCheck, UserCircle
} from 'lucide-react';
import { EmptyArt } from './Art';

export const Alert = ({ type = 'error', children }) =>
  children ? <div role={type === 'error' ? 'alert' : 'status'} className={`alert alert-${type}`}>{children}</div> : null;

export const Loading = ({ text = 'Loading...' }) => <p className="muted" style={{ padding: '1rem 0' }}>{text}</p>;

export const Empty = ({ children }) => (
  <div className="empty"><EmptyArt /><p>{children}</p></div>
);

// color: green | yolk | blue | red | amber | purple | teal | pink (omit to cycle colors automatically). tone="bad" turns the number red.
export const Stat = ({ label, value, sub, tone, icon: Icon, color }) => (
  <div className={`card stat ${color ? `tone-${color}` : 'auto'}`}>
    <div className="stat-top">
      {Icon && <span className="stat-icon"><Icon size={20} /></span>}
      <div className="stat-label">{label}</div>
    </div>
    <div className="stat-value" style={tone === 'bad' ? { color: 'var(--comb)' } : undefined}>{value}</div>
    {sub && <div className="stat-sub">{sub}</div>}
  </div>
);

export const Tabs = ({ value, onChange, options }) => (
  <div className="tabs" role="tablist">
    {options.map((o) => (
      <button key={o.value} type="button" role="tab" aria-selected={value === o.value}
        className={`tab ${value === o.value ? 'active' : ''}`} onClick={() => onChange(o.value)}>
        {o.label}
      </button>
    ))}
  </div>
);

const ROUTE_ICONS = {
  '/': [LayoutDashboard, 'green'], '/flocks': [Bird, 'amber'], '/eggs': [Egg, 'yolk'], '/feed': [Wheat, 'blue'], '/mortality': [AlertTriangle, 'red'],
  '/inventory': [Package, 'amber'], '/finance': [DollarSign, 'teal'], '/ai-forecast': [TrendingUp, 'purple'], '/ai-anomalies': [ShieldAlert, 'pink'],
  '/feed-optimizer': [Calculator, 'pink'], '/biosecurity': [ShieldCheck, 'green'], '/profile': [UserCircle, 'blue']
};

export const PageHeader = ({ title, subtitle, children }) => {
  const [Icon, tone] = ROUTE_ICONS[useLocation().pathname] || [];
  return (
    <div className="page-header">
      <div className="page-title">
        {Icon && <span className={`page-icon tone-${tone}`}><Icon size={24} /></span>}
        <div>
          <h1>{title}</h1>
          {subtitle && <p className="muted">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
};
