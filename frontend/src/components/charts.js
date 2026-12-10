import React from 'react';
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement,
  Title, Tooltip, Legend, Filler
} from 'chart.js';
import { Line as RawLine, Bar as RawBar, Doughnut as RawDoughnut } from 'react-chartjs-2';
import { useTheme } from '../context/ThemeContext';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Title, Tooltip, Legend, Filler);
ChartJS.defaults.font.family = "'Figtree Variable', 'Figtree', system-ui, sans-serif";
ChartJS.defaults.font.size = 12;
ChartJS.defaults.elements.bar.borderRadius = 7;
ChartJS.defaults.elements.line.borderWidth = 3;
ChartJS.defaults.elements.point.radius = 3;
ChartJS.defaults.elements.point.hoverRadius = 6;
ChartJS.defaults.plugins.tooltip.padding = 10;
ChartJS.defaults.plugins.tooltip.cornerRadius = 10;

const THEMES = {
  light: { text: '#5b6f64', grid: '#e8f0ea', arc: '#ffffff', tipBg: '#0f3d2e', tipText: '#ffffff' },
  dark: { text: '#a9c0b3', grid: '#1f3429', arc: '#111f18', tipBg: '#e8f4ed', tipText: '#0f2219' }
};

/** Sets Chart.js defaults for day or night mode. Called by the ThemeProvider before charts are drawn. */
export function applyChartTheme(theme) {
  const t = THEMES[theme] || THEMES.light;
  ChartJS.defaults.color = t.text;
  ChartJS.defaults.borderColor = t.grid;
  ChartJS.defaults.elements.arc.borderColor = t.arc;
  ChartJS.defaults.elements.arc.borderWidth = 3;
  ChartJS.defaults.plugins.tooltip.backgroundColor = t.tipBg;
  ChartJS.defaults.plugins.tooltip.titleColor = t.tipText;
  ChartJS.defaults.plugins.tooltip.bodyColor = t.tipText;
}

// Re-create a chart when the theme flips so axis, grid and label colors update.
const themed = (Chart) => function ThemedChart(props) {
  const { theme } = useTheme();
  return <Chart key={theme} {...props} />;
};
export const Line = themed(RawLine);
export const Bar = themed(RawBar);
export const Doughnut = themed(RawDoughnut);

/** Vertical gradient fill for line areas and bars: strong at the top, fading to nothing. */
export const gradientFill = (hex, top = '88', bottom = '08') => (context) => {
  const { chart } = context;
  if (!chart.chartArea) return `${hex}33`;
  const g = chart.ctx.createLinearGradient(0, chart.chartArea.top, 0, chart.chartArea.bottom);
  g.addColorStop(0, `${hex}${top}`);
  g.addColorStop(1, `${hex}${bottom}`);
  return g;
};
export const barGradient = (hex) => (context) => {
  const { chart } = context;
  if (!chart.chartArea) return hex;
  const g = chart.ctx.createLinearGradient(0, chart.chartArea.top, 0, chart.chartArea.bottom);
  g.addColorStop(0, hex);
  g.addColorStop(1, `${hex}99`);
  return g;
};

export const COLORS = ['#22c55e', '#f5b82e', '#3b82f6', '#f43f5e', '#14b8a6', '#8b5cf6', '#fb923c'];
export const REVENUE_COLORS = ['#14b8a6', '#22c55e', '#3b82f6', '#8b5cf6', '#f5b82e', '#f43f5e'];
const tk = (n) => `Tk ${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const baseOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 16 } } },
  scales: { x: { grid: { display: false } }, y: { beginAtZero: true, border: { display: false } } }
};
// Doughnut charts show amounts of money, so tooltips read "Tk 12,500.00"
export const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '62%',
  plugins: {
    legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 16 } },
    tooltip: { callbacks: { label: (c) => ` ${c.label}: ${tk(c.parsed)}` } }
  }
};
// Bar/line charts of money (finance, feed simulator)
export const moneyOptions = {
  ...baseOptions,
  plugins: { ...baseOptions.plugins, tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${tk(c.parsed.y)}` } } }
};
