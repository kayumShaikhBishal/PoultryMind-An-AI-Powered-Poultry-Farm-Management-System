import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

/** Sun / moon switch for day and night mode. */
export default function ThemeToggle({ className = '' }) {
  const { theme, toggle } = useTheme();
  const night = theme === 'dark';
  return (
    <button type="button" className={`theme-toggle ${className}`} onClick={toggle}
      aria-label={night ? 'Switch to day mode' : 'Switch to night mode'} title={night ? 'Day mode' : 'Night mode'}>
      <span className="theme-track" aria-hidden="true">
        <Sun size={15} className="ic-sun" />
        <Moon size={15} className="ic-moon" />
        <span className="theme-thumb" />
      </span>
    </button>
  );
}
