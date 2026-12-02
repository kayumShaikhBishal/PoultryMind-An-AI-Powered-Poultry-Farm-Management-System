import React, { createContext, useCallback, useContext, useState } from 'react';
import { applyChartTheme } from '../components/charts';

const ThemeContext = createContext({ theme: 'light', toggle: () => {} });

const initialTheme = () => {
  try {
    const saved = localStorage.getItem('pm_theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch (e) { /* storage unavailable */ }
  return typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

/** Day / night mode. Sets data-theme on <html>, remembers the choice, follows the system setting the first time. */
export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const t = initialTheme();
    document.documentElement.dataset.theme = t;
    return t;
  });
  applyChartTheme(theme); // must run before charts are created in this render pass

  const toggle = useCallback(() => {
    setTheme((t) => {
      const next = t === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem('pm_theme', next); } catch (e) { /* ignore */ }
      return next;
    });
  }, []);

  return <ThemeContext.Provider value={{ theme, toggle }}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
