import React from 'react';
import { Egg, TrendingUp, Calculator, ShieldCheck } from 'lucide-react';
import { FarmScene, FarmBackdrop, LogoMark } from './Art';
import ThemeToggle from './ThemeToggle';

const POINTS = [
  [Egg, 'Log eggs, feed and losses in seconds', 'yolk'],
  [TrendingUp, 'AI forecasts and early warnings', 'blue'],
  [Calculator, 'Compare feed plans and project profit', 'pink'],
  [ShieldCheck, 'Keep biosecurity checks on schedule', 'green']
];

/** Sign-in / register layout: a full-screen farm background with the headline on the left and a glass form card on the right. */
export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="auth-page">
      <FarmBackdrop />
      <ThemeToggle className="auth-theme" />
      <section className="auth-hero" aria-label="About PoultryMind">
        <FarmScene className="scene-compact" />
        <div className="hero-copy">
          <div className="hero-brand"><LogoMark size={42} /><span className="brand-name">PoultryMind</span></div>
          <p className="hero-title" role="presentation" style={{ fontFamily: 'var(--font-display)' }}>{title}</p>
          <p className="hero-sub">{subtitle}</p>
          <ul className="hero-points">
            {POINTS.map(([Icon, text, tone]) => (
              <li key={text}><span className={`pt tone-${tone}`}><Icon size={18} /></span>{text}</li>
            ))}
          </ul>
        </div>
      </section>
      <main className="auth-panel">{children}</main>
    </div>
  );
}
