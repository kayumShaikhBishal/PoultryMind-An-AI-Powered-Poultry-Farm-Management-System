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
  light: { text: '#5b6f64', grid: '#e8f0ea', arc: '#ffffff', tipBg: '#0f3d2e', tipText: '#ffffff', ink: '#10231b', barGrid: '#dfe7e2' },
  dark: { text: '#a9c0b3', grid: '#1f3429', arc: '#111f18', tipBg: '#e8f4ed', tipText: '#0f2219', ink: '#e8f4ed', barGrid: '#27402f' }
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
export const COLORS = ['#22c55e', '#f5b82e', '#3b82f6', '#f43f5e', '#14b8a6', '#8b5cf6', '#fb923c'];
export const REVENUE_COLORS = ['#14b8a6', '#22c55e', '#3b82f6', '#8b5cf6', '#f5b82e', '#f43f5e'];
const tk = (n) => `Tk ${Number(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/* ------------------------------------------------------------------ *
 *  Bar charts - one shared look (see components/charts.js `Bar`)
 *  Dark-green gradient bars that fade to nothing, rounded tops, light
 *  horizontal grid, bold axis labels and a frosted-glass tooltip.
 *  Pages only pass data; any dataset with a plain hex backgroundColor
 *  gets the look automatically.
 *
 *  Optional dataset keys used by the tooltip:
 *    pmFormat   'money' to show "Tk 1,200.00" (default: plain number)
 *    pmExtras   array (one entry per bar) of [{ label, value, wide }] shown under the date
 *    pmTitlePrefix  text before the date, e.g. 'Week of '
 * ------------------------------------------------------------------ */
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})/;
const MONTH_RE = /^(\d{4})-(\d{2})$/;
const fmtTick = (s) => {
  const d = DATE_RE.exec(s); if (d) return `${d[3]}/${d[2]}/${d[1]}`;
  const m = MONTH_RE.exec(s); if (m) return `${m[2]}/${m[1]}`;
  return String(s);
};
const fmtDate = (s) => {
  const d = DATE_RE.exec(s); if (d) return `${Number(d[3])} ${MONTHS[Number(d[2]) - 1]} ${d[1]}`;
  const m = MONTH_RE.exec(s); if (m) return `${MONTHS[Number(m[2]) - 1]} ${m[1]}`;
  return String(s);
};

const parseHex = (hex) => {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const rgba = (hex, a) => { const [r, g, b] = parseHex(hex); return `rgba(${r},${g},${b},${a})`; };
const shade = (hex, amt) => { const [r, g, b] = parseHex(hex); return `rgb(${Math.round(r * (1 - amt))},${Math.round(g * (1 - amt))},${Math.round(b * (1 - amt))})`; };
const isHex = (v) => typeof v === 'string' && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v);

/**
 * Bar fill: deep colour at the top of the chart fading to transparent at the zero line.
 * The gradient is anchored to the chart (not each bar), so taller bars read darker.
 * Negative bars (e.g. a loss) fade the other way, from the zero line down.
 */
export const barGradient = (hex, theme = 'light') => (ctx) => {
  const { chart } = ctx;
  const area = chart.chartArea;
  if (!area || !ctx.parsed) return hex; // first layout pass, or a legend swatch
  const scale = chart.scales[ctx.dataset.yAxisID || 'y'];
  if (!scale) return hex;
  // Anchor the fade to the tallest / lowest value so the biggest bar always gets the deepest colour
  const all = chart.data.datasets.flatMap((d) => d.data || []).map(Number).filter(Number.isFinite);
  const base = scale.getPixelForValue(0);
  const peak = scale.getPixelForValue(Math.max(0, ...all));
  const trough = scale.getPixelForValue(Math.min(0, ...all));
  const strong = theme === 'dark' ? hex : shade(hex, 0.5);
  const neg = ctx.parsed.y < 0;
  const g = neg ? chart.ctx.createLinearGradient(0, base, 0, trough) : chart.ctx.createLinearGradient(0, peak, 0, base);
  const stops = [strong, rgba(hex, 0.55), rgba(hex, 0)];
  if (neg) stops.reverse();
  stops.forEach((c, i) => g.addColorStop(i / 2, c));
  return g;
};

const styleBarData = (data, theme, stacked) => ({
  ...data,
  datasets: (data?.datasets || []).map((ds) => {
    const hex = isHex(ds.backgroundColor) ? ds.backgroundColor : null;
    const hasNegative = (ds.data || []).some((v) => Number(v) < 0);
    return {
      borderWidth: 0,
      borderSkipped: false,
      borderRadius: stacked ? 4 : hasNegative ? 10 : { topLeft: 12, topRight: 12, bottomLeft: 0, bottomRight: 0 },
      barPercentage: 0.82,
      categoryPercentage: 0.9,
      maxBarThickness: 56,
      ...ds,
      ...(hex ? { pmColor: hex, backgroundColor: stacked ? hex : barGradient(hex, theme) } : {})
    };
  })
});

// ---- frosted-glass tooltip (plain DOM, styled by .pm-tip in index.css) ----
const el = (tag, cls, text) => {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined && text !== null) n.textContent = text; // textContent: notes are user input
  return n;
};
const fmtVal = (v, ds) => (ds.pmFormat === 'money' ? tk(v) : Number(v).toLocaleString());

function pmTooltip({ chart, tooltip }) {
  const host = chart.canvas.parentNode;
  let tip = host.querySelector(':scope > .pm-tip');
  if (!tip) { tip = el('div', 'pm-tip'); tip.setAttribute('role', 'status'); host.appendChild(tip); }
  const pts = tooltip.dataPoints || [];
  if (tooltip.opacity === 0 || pts.length === 0) { tip.classList.remove('show'); return; }

  const first = pts[0];
  const date = (first.dataset.pmTitlePrefix || '') + fmtDate(first.label);
  tip.replaceChildren();

  if (pts.length === 1) {
    const ds = first.dataset;
    const head = el('div', 'pm-tip-head');
    const big = el('span', 'pm-tip-big', fmtVal(first.raw, ds));
    if (ds.pmColor) big.style.color = ds.pmColor;
    head.append(big, el('span', 'pm-tip-unit', ds.label || ''));
    tip.append(head, el('div', 'pm-tip-date', date));
    const extras = ds.pmExtras && ds.pmExtras[first.dataIndex];
    if (extras && extras.length) {
      const grid = el('div', 'pm-tip-grid');
      extras.forEach((x) => {
        const cell = el('div', x.wide ? 'pm-tip-cell wide' : 'pm-tip-cell');
        cell.append(el('span', 'pm-tip-k', x.label));
        if (x.value !== undefined && x.value !== null && x.value !== '') cell.append(el('strong', 'pm-tip-v', x.value));
        grid.append(cell);
      });
      tip.append(grid);
    }
  } else {
    tip.append(el('div', 'pm-tip-date pm-tip-title', date));
    pts.forEach((p) => {
      const row = el('div', 'pm-tip-row');
      const dot = el('i', 'pm-dot');
      if (p.dataset.pmColor) dot.style.background = p.dataset.pmColor;
      row.append(dot, el('span', 'pm-tip-k', p.dataset.label || ''), el('strong', 'pm-tip-v', fmtVal(p.raw, p.dataset)));
      tip.append(row);
    });
  }

  tip.classList.add('show');
  const w = tip.offsetWidth; const h = tip.offsetHeight;
  let left = tooltip.caretX + 14;
  if (left + w > host.clientWidth - 4) left = tooltip.caretX - w - 14; // flip to the left near the right edge
  const top = Math.min(Math.max(4, tooltip.caretY + 10), Math.max(4, host.clientHeight - h - 4));
  tip.style.left = `${Math.max(4, left)}px`;
  tip.style.top = `${top}px`;
}

// Legend swatches use the solid dataset colour (a gradient sampled at the legend's position would be transparent)
const solidLegend = (chart) => ChartJS.defaults.plugins.legend.labels.generateLabels(chart).map((l) => {
  const ds = chart.data.datasets[l.datasetIndex];
  return ds && ds.pmColor ? { ...l, fillStyle: ds.pmColor, strokeStyle: ds.pmColor } : l;
});

const barDefaults = (theme, rotateLabels) => {
  const t = THEMES[theme] || THEMES.light;
  const axisText = { color: t.ink, font: { weight: 600 } };
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    layout: { padding: { top: 6, right: 6 } },
    plugins: {
      legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 16, generateLabels: solidLegend } },
      tooltip: { enabled: false, external: pmTooltip }
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { ...axisText, padding: 8, minRotation: rotateLabels ? 45 : 0, maxRotation: 45, callback(v) { return fmtTick(this.getLabelForValue(v)); } }
      },
      y: { beginAtZero: true, border: { display: false }, grid: { color: t.barGrid, drawTicks: false }, ticks: { ...axisText, padding: 12 } }
    }
  };
};

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const merge = (a, b) => {
  if (!isObj(b)) return a;
  const out = { ...a };
  Object.keys(b).forEach((k) => {
    if (b[k] === undefined) return;
    out[k] = isObj(a?.[k]) && isObj(b[k]) ? merge(a[k], b[k]) : b[k];
  });
  return out;
};

/** Bar chart with the PoultryMind look. Pass data (hex backgroundColor per dataset) and, optionally, option overrides. */
export function Bar({ data, options, ...rest }) {
  const { theme } = useTheme();
  const stacked = !!(options?.scales?.x?.stacked || options?.scales?.y?.stacked);
  const rotate = (data?.labels || []).some((l) => DATE_RE.test(String(l)));
  let opts = merge(barDefaults(theme, rotate), options);
  if (!options?.plugins?.legend && (data?.datasets?.length || 0) < 2) opts = merge(opts, { plugins: { legend: { display: false } } });
  return <RawBar key={theme} data={styleBarData(data, theme, stacked)} options={opts} {...rest} />;
}

/** Tooltip rows for an egg-production bar: damaged, source (Live or Sample) and the day's note. */
export const eggTooltipRows = (r, showNote = true) => [
  { label: 'Damaged', value: String(r.damaged_eggs ?? 0).padStart(2, '0') },
  { label: 'Source', value: r.source || 'Live' },
  ...(showNote ? [{ label: 'Note', value: (r.notes || '').slice(0, 90), wide: true }] : [])
];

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
