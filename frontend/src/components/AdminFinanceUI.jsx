import React, { useEffect, useRef } from 'react';
import { Chart as ChartJS, ArcElement, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler, Tooltip, Legend } from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { useTheme } from '../context/ThemeContext';
import './AdminFinance.css';

ChartJS.register(ArcElement, CategoryScale, LinearScale, BarElement, PointElement, LineElement, Filler, Tooltip, Legend);
export const amount = (value, currency = localStorage.getItem('currencySymbol') || 'LKR') => `${currency} ${Number(value || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const localDate = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`; };
export function Metric({ label, value, hint, icon = 'wallet2', tone = '' }) {
  return <article className={`finance-metric ${tone} ${tone === 'featured' ? 'system-featured-card' : ''}`}><div className="finance-metric-top"><span>{label}</span><i className={`bi bi-${icon}`} aria-hidden="true" /></div><strong>{value}</strong><small>{hint}</small></article>;
}
export function Panel({ title, subtitle, children, action, className = '' }) {
  return <section className={`finance-panel ${className}`}><header><div><h3>{title}</h3>{subtitle && <p>{subtitle}</p>}</div>{action}</header>{children}</section>;
}
export function Empty({ text = 'No activity in this period.' }) { return <div className="finance-empty"><i className="bi bi-bar-chart" aria-hidden="true" /><p>{text}</p></div>; }
export function FinanceChart({ labels, datasets, donut = false, horizontal = false, currency = false, fontSize = 11 }) {
  const { theme, chartColors } = useTheme();
  const colors = chartColors;
  if (!datasets.some(series => series.data.some(v => Number(v) !== 0))) return <Empty />;
  const text = theme === 'dark' ? '#cbd5e1' : '#64748b';
  const fmt = value => currency ? amount(value, typeof currency === 'string' ? currency : undefined) : Number(value).toLocaleString();
  const data = { labels, datasets: datasets.map((series, index) => ({ backgroundColor: donut ? colors : colors[index % colors.length], borderWidth: 0, borderRadius: donut ? 3 : 5, maxBarThickness: 30, ...series })) };
  const options = {
    responsive: true, maintainAspectRatio: false, indexAxis: horizontal ? 'y' : 'x', cutout: '76%',
    plugins: { legend: { display: donut || datasets.length > 1, position: 'bottom', labels: { color: text, usePointStyle: true, pointStyle: 'circle', boxWidth: 7, padding: 20, font: { size: fontSize } } }, tooltip: { backgroundColor: '#17252b', padding: 12, cornerRadius: 9, callbacks: { label: ctx => `${ctx.dataset.label || ctx.label}: ${fmt(donut ? ctx.parsed : ctx.parsed[horizontal ? 'x' : 'y'])}` } } },
    ...(donut ? {} : { scales: {
      [horizontal ? 'y' : 'x']: { border: { display: false }, grid: { display: false }, ticks: { color: text, font: { size: fontSize } } },
      [horizontal ? 'x' : 'y']: { beginAtZero: true, border: { display: false }, grid: { color: theme === 'dark' ? '#ffffff0d' : '#102c4210' }, ticks: { color: text, maxTicksLimit: 5, precision: currency ? undefined : 0, callback: v => new Intl.NumberFormat(undefined, { notation: 'compact' }).format(v) } }
    } })
  };
  return <div className={`finance-chart ${donut ? 'donut' : ''}`} role="img" aria-label={`${datasets.map(s => s.label).join(', ')} chart`}>
    {donut ? <Doughnut key={`${theme}-${chartColors.join()}`} data={data} options={options} /> : <Bar key={`${theme}-${chartColors.join()}`} data={data} options={options} />}
    <table className="visually-hidden"><caption>Chart data</caption><thead><tr><th>Category</th>{datasets.map((s, i) => <th key={i}>{s.label}</th>)}</tr></thead><tbody>{labels.map((label, i) => <tr key={i}><th>{label}</th>{datasets.map((s, j) => <td key={j}>{fmt(s.data[i])}</td>)}</tr>)}</tbody></table>
  </div>;
}
export function FinanceModal({ title, onClose, children, busy }) {
  const ref = useRef();
  useEffect(() => { const dialog = ref.current; dialog.showModal(); return () => dialog.close(); }, []);
  return <dialog ref={ref} className="finance-dialog" aria-labelledby="finance-modal-title" onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}><header><h3 id="finance-modal-title">{title}</h3><button type="button" className="btn btn-light" aria-label="Close dialog" disabled={busy} onClick={onClose}>×</button></header>{children}</dialog>;
}
