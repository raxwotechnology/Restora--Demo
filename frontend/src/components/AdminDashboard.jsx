import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../api';
import PageSkeleton from './Skeleton';
import PageHero from './PageHero';
import { FaChartLine } from 'react-icons/fa';
import './AdminDashboard.css';
import { amount, Metric, Panel, Empty, FinanceChart } from './AdminFinanceUI';

const periods = [['today', 'Today'], ['week', 'This week'], ['month', 'This month'], ['custom', 'Custom range']];
export default function AdminDashboard() {
  const [period, setPeriod] = useState('month');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [range, setRange] = useState({ period: 'month' });
  const [summary, setSummary] = useState(null);
  const [trend, setTrend] = useState(null);
  const [trendError, setTrendError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [updated, setUpdated] = useState(null);
  const [channelMetric, setChannelMetric] = useState('revenue');
  const year = new Date().getFullYear();
  useEffect(() => {
    const controller = new AbortController();
    const start = new Date(); const end = new Date();
    start.setHours(0, 0, 0, 0); end.setHours(23, 59, 59, 999);
    if (range.period === 'week') start.setDate(start.getDate() - (start.getDay() + 6) % 7);
    if (range.period === 'month') start.setDate(1);
    if (range.period === 'custom') {
      start.setTime(new Date(`${range.from}T00:00:00`).getTime());
      end.setTime(new Date(`${range.to}T23:59:59.999`).getTime());
    }
    setLoading(true); setError('');
    axios.get(`${API_BASE_URL}/api/auth/admin/summary`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, params: { startDate: start.toISOString(), endDate: end.toISOString() }, signal: controller.signal })
      .then(({ data }) => { setSummary(data); setUpdated(new Date()); })
      .catch(e => { if (!axios.isCancel(e)) setError('Could not load restaurant performance. Please try again.'); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [range, refresh]);
  useEffect(() => {
    const controller = new AbortController(); setTrendError('');
    axios.get(`${API_BASE_URL}/api/auth/admin/trend/monthly`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, params: { year }, signal: controller.signal })
      .then(({ data }) => setTrend(data)).catch(e => { if (!axios.isCancel(e)) setTrendError('Annual trend could not be loaded.'); });
    return () => controller.abort();
  }, [year, refresh]);
  const selectPeriod = value => { setPeriod(value); if (value !== 'custom') setRange({ period: value }); };
  const s = summary || {};
  const payment = s.paymentBreakdown || {};
  const paymentValues = [(payment.cash || 0) - (payment.cashdue || 0), payment.card || 0, payment.bank || 0];
  const costs = [s.totalSupplierExpenses || 0, s.totalBills || 0, s.totalSalaries || 0, s.totalOtherExpenses || 0];
  const channels = [s.orderTypeSummary?.dineIn, s.orderTypeSummary?.takeaway, s.orderTypeSummary?.delivery];
  const rangeLabel = range.period === 'custom' ? `${range.from} – ${range.to}` : periods.find(([key]) => key === range.period)?.[1];
  const list = rows => rows.map(([label, value], i) => <div className="finance-list-row" key={i}><span>{label}</span><strong>{value}</strong></div>);
  return <div className="container py-4 admin-dashboard">
    <PageHero icon={FaChartLine} title="Admin Dashboard" subtitle="Your restaurant performance, income and expenses at a glance.">
      <Link className="btn btn-light" to="/admin/bank"><i className="bi bi-bank me-2" />Bank accounts</Link>
      <Link className="btn btn-primary" to="/admin/transactions">Transactions <i className="bi bi-arrow-up-right ms-1" /></Link>
    </PageHero>
    <div className="finance-toolbar"><div className="finance-tabs" aria-label="Dashboard period">{periods.map(([key, label]) => <button key={key} className={period === key ? 'active' : ''} aria-pressed={period === key} onClick={() => selectPeriod(key)}>{label}</button>)}</div>{period === 'custom' && <form className="finance-actions" onSubmit={e => { e.preventDefault(); if (from && to && from <= to) setRange({ period: 'custom', from, to }); }}><label>From<input required type="date" className="form-control" value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} /></label><label>To<input required type="date" className="form-control" value={to} min={from || undefined} onChange={e => setTo(e.target.value)} /></label><button className="btn btn-primary" disabled={!from || !to || from > to}>Apply</button></form>}<div className="finance-actions ms-auto"><span className="finance-note">{loading ? 'Updating…' : updated ? `Updated ${updated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}</span><button className="btn btn-light" aria-label="Refresh dashboard" disabled={loading} onClick={() => setRefresh(n => n + 1)}><i className="bi bi-arrow-clockwise" /></button></div></div>
    {error ? <div role="alert" className="alert alert-danger">{error} <button className="btn btn-sm btn-light" onClick={() => setRefresh(n => n + 1)}>Retry</button></div> : loading ? <PageSkeleton kpis={4} rows={4} cols={3} /> : <>
      <div className="finance-metrics"><Metric label="Total income" value={amount(s.totalIncome)} hint={`${rangeLabel} · orders & other income`} icon="graph-up-arrow" tone="featured" /><Metric label="Operating expenses" value={amount(s.totalCost)} hint="Suppliers, bills, salaries & other costs" icon="arrow-up-right" /><Metric label="Net profit" value={amount(s.netProfit)} hint={s.totalIncome ? `${(s.netProfit / s.totalIncome * 100).toFixed(1)}% profit margin` : 'No income recorded in this period'} icon="bar-chart" /><Metric label="Total orders" value={Number(s.totalOrders || 0).toLocaleString()} hint={`Average order ${amount(s.totalOrders ? s.totalOrdersIncome / s.totalOrders : 0)}`} icon="bag-check" /></div>
      <div className="finance-grid"><Panel title="Revenue & expenses" subtitle={`Monthly overview · ${year} · independent of the period filter`} action={<span className="finance-badge">{year}</span>}>
        {trendError ? <div className="finance-empty" role="alert">{trendError}<button className="btn btn-sm btn-light" onClick={() => setRefresh(n => n + 1)}>Retry</button></div> : trend ? <FinanceChart fontSize={12} labels={trend.months} datasets={[{ label: 'Revenue', data: trend.income.map((v, i) => v + (trend.otherIncome?.[i] || 0)) }, { label: 'Expenses', data: trend.income.map((_, i) => (trend.supplierExpenses?.[i] || 0) + (trend.utilityBills?.[i] || 0) + (trend.salaries?.[i] || 0) + (trend.otherExpenses?.[i] || 0)) }]} currency /> : <div className="finance-empty" role="status">Loading annual trend…</div>}
      </Panel><Panel title="Sales by channel" subtitle={`${rangeLabel} · compare your order channels`} action={<select className="form-select form-select-sm" style={{ width: 100 }} aria-label="Channel chart metric" value={channelMetric} onChange={e => setChannelMetric(e.target.value)}><option value="revenue">Revenue</option><option value="orders">Orders</option></select>}><FinanceChart fontSize={12} labels={['Dine-in', 'Pickup', 'Delivery']} datasets={[{ label: channelMetric === 'revenue' ? 'Revenue' : 'Orders', data: channels.map(c => c?.[channelMetric === 'revenue' ? 'total' : 'count'] || 0) }]} currency={channelMetric === 'revenue'} /></Panel></div>
      <div className="finance-grid thirds"><Panel title="Payment mix" subtitle={`Collected payments · ${rangeLabel}`}><FinanceChart fontSize={12} donut currency labels={['Cash', 'Card', 'Bank transfer']} datasets={[{ label: 'Collected', data: paymentValues }]} />{list(['Cash', 'Card', 'Bank transfer'].map((label, i) => [label, amount(paymentValues[i])]))}</Panel><Panel title="Expense breakdown" subtitle={`Where your money goes · ${rangeLabel}`}><FinanceChart fontSize={12} donut currency labels={['Suppliers', 'Bills', 'Salaries', 'Other']} datasets={[{ label: 'Expenses', data: costs }]} />{list(['Suppliers', 'Utility bills', 'Staff salaries', 'Other expenses'].map((label, i) => [label, amount(costs[i])]))}</Panel><Panel title="Order status" subtitle={`Kitchen & fulfilment · ${rangeLabel}`}><FinanceChart fontSize={12} donut labels={Object.keys(s.statusCounts || {})} datasets={[{ label: 'Orders', data: Object.values(s.statusCounts || {}) }]} />{list([['Updates after 30 minutes', s.delayedOrders || 0], ['Updates on a later day', s.nextDayStatusUpdates || 0]])}<Link className="btn btn-light btn-sm mt-3" to="/cashier/orders">View order history <i className="bi bi-arrow-right ms-2" /></Link></Panel></div>
      <div className="finance-grid"><Panel title="Bestselling menu items" subtitle={`Top 6 by quantity sold · ${rangeLabel}`} action={<Link className="btn btn-sm btn-light" to="/kitchen/menu">Manage menu</Link>}><FinanceChart fontSize={12} horizontal labels={(s.topMenus || []).slice(0, 6).map(m => m.name)} datasets={[{ label: 'Units sold', data: (s.topMenus || []).slice(0, 6).map(m => m.count) }]} /></Panel><Panel title="Income details" subtitle={rangeLabel}>{list([['Order income', amount(s.totalOrdersIncome)], ['Order item profit', amount(s.totalOrdersNetIncome)], ['Other income', amount(s.totalOtherIncome)], ['Delivery orders', s.totaldeliveryOrders || 0], ['Delivery charges', amount(s.totaldeliveryOrdersIncome)], ['Service charges', amount(s.totalServiceChargeIncome)]])}<p className="finance-note">Delivery and service charges are shown for reference and may already be included in order income.</p></Panel></div>
      <div className="finance-grid equal"><Panel title="Delivery locations" subtitle={`Order volume & delivery charges · ${rangeLabel}`}>{s.deliveryPlacesBreakdown?.length ? <div className="table-responsive"><table className="finance-table"><thead><tr><th>Location</th><th>Orders</th><th className="text-end">Delivery charges</th></tr></thead><tbody>{s.deliveryPlacesBreakdown.map((place, i) => <tr key={i}><td>{place.placeName}</td><td>{place.count}</td><td className="money">{amount(place.totalCharge)}</td></tr>)}</tbody></table></div> : <Empty text="No delivery activity in this period." />}</Panel><Panel title="Team service earnings" subtitle={`Service charges by waiter · ${rangeLabel}`}>{s.waiterServiceEarnings?.length ? list(s.waiterServiceEarnings.slice(0, 10).map((entry, i) => [entry.waiterName || `Waiter ${i + 1}`, amount(entry.totalServiceCharge)])) : <Empty text="Service earnings will appear when orders include a waiter and service charge." />}</Panel></div>
    </>}
  </div>;
}
