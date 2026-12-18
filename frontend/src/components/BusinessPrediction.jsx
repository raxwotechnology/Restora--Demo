import React, { useEffect, useState } from 'react';
import axios from 'axios';
import API_BASE_URL from '../api';
import PageHero from './PageHero';
import { FaChartBar, FaMagic } from 'react-icons/fa';
import { Metric, Panel, Empty } from './AdminFinanceUI';
import PageSkeleton from './Skeleton';
import './Insights.css';

const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });
const sum = (list, i) => (list || [])[i] || 0;
export default function BusinessPrediction() {
  const year = new Date().getFullYear();
  const [trend, setTrend] = useState(null), [error, setError] = useState(''), [analysis, setAnalysis] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { axios.get(`${API_BASE_URL}/api/auth/admin/trend/monthly`, { headers: headers(), params: { year } }).then(({ data }) => setTrend(data)).catch(() => setError('Could not load business history.')); }, [year]);
  const completeMonths = Math.max(0, new Date().getMonth());
  const monthly = trend ? Array.from({ length: completeMonths }, (_, i) => ({ month: trend.months[i], revenue: sum(trend.income, i) + sum(trend.otherIncome, i), expenses: sum(trend.supplierExpenses, i) + sum(trend.utilityBills, i) + sum(trend.salaries, i) + sum(trend.otherExpenses, i), orders: sum(trend.orderCounts, i) })) : [];
  const recent = monthly.slice(-3);
  const weights = recent.length === 3 ? [1, 2, 3] : recent.map((_, i) => i + 1);
  const forecast = key => recent.length ? Math.round(recent.reduce((total, row, i) => total + row[key] * weights[i], 0) / weights.reduce((a, b) => a + b, 0)) : 0;
  const next = { revenue: forecast('revenue'), expenses: forecast('expenses'), orders: forecast('orders') };
  const currency = localStorage.getItem('currencySymbol') || 'Rs.';
  const money = n => `${currency} ${Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  const explain = async () => { setBusy(true); setError(''); try { const { data } = await axios.post(`${API_BASE_URL}/api/admin/insights/explain`, { context: { completeMonths: recent, forecast: next, method: 'weighted average of last three complete months', currency } }, { headers: headers() }); setAnalysis(data.analysis); } catch (e) { setError(e.response?.data?.error || 'AI analysis failed.'); } finally { setBusy(false); } };
  return <div className="container py-4 insights-page"><PageHero icon={FaChartBar} title="Business Prediction" subtitle="Forecast next month's restaurant activity from completed monthly records." />
    {error && <div className="alert alert-danger">{error}</div>}
    {!trend ? !error && <PageSkeleton kpis={4} rows={3} cols={4} /> : recent.length < 2 ? <Panel title="Building your forecast"><Empty text="At least two complete months of history are needed for a useful forecast." /></Panel> : <><div className="finance-metrics"><Metric label="Forecast revenue" value={money(next.revenue)} hint="Estimated monthly income" icon="graph-up-arrow" tone="featured" /><Metric label="Forecast expenses" value={money(next.expenses)} hint="Estimated operating costs" icon="arrow-up-right" /><Metric label="Forecast profit" value={money(next.revenue - next.expenses)} hint="Revenue less expenses" icon="bar-chart" /><Metric label="Forecast orders" value={next.orders.toLocaleString()} hint="Expected monthly order volume" icon="bag-check" /></div>
      <Panel title="Recent completed months" subtitle="The recorded figures behind your forecast." action={<span className="finance-badge">{year}</span>}><div className="table-responsive"><table className="finance-table"><thead><tr><th>Month</th><th className="text-end">Revenue</th><th className="text-end">Expenses</th><th className="text-end">Orders</th></tr></thead><tbody>{recent.map(row => <tr key={row.month}><td>{row.month} {year}</td><td className="money">{money(row.revenue)}</td><td className="money">{money(row.expenses)}</td><td className="text-end">{row.orders}</td></tr>)}</tbody></table></div><p className="finance-note mb-0">Forecast uses a weighted average of up to three completed months, with more weight on recent months. It is an estimate and does not account for holidays, new branches or one-off events.</p></Panel>
      <Panel className="mt-4" title="AI business analysis" subtitle="Understand your forecast and plan the next steps." action={<button className="btn btn-outline-secondary btn-sm" onClick={explain} disabled={busy}><FaMagic className="me-2" />{busy ? 'Analysing…' : 'Analyse forecast'}</button>}><p className="insight-form-note">Only aggregate monthly figures are sent to the configured AI provider; no customer details are included.</p>{analysis && <p className="insight-analysis-text">{analysis}</p>}</Panel></>}
  </div>;
}
