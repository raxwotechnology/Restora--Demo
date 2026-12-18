import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { FiArchive, FiArrowDownLeft, FiArrowUpRight, FiCheck, FiCheckCircle, FiChevronLeft, FiChevronRight, FiClock, FiDownload, FiFilter, FiLayers, FiPlus, FiRefreshCw, FiSearch, FiSliders, FiX, FiAlertCircle, FiArrowRight } from 'react-icons/fi';
import API from '../api';
import PageHero from './PageHero';
import './AdminStock.css';

const statusOf = item => Number(item.currentQty) <= 0 ? 'out' : Number(item.currentQty) <= Number(item.minimumQty) ? 'low' : 'healthy';
const statuses = { healthy: 'In stock', low: 'Low stock', out: 'Out of stock' };
const number = value => Number(value || 0).toLocaleString();
const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });
const initials = name => name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase();
function StockBadge({ item }) { const status = statusOf(item); return <span className={`stock-badge ${status}`}><span />{statuses[status]}</span>; }

function AdjustmentDialog({ item, onClose, onSaved }) {
  const dialog = useRef(null);
  const [current, setCurrent] = useState(item);
  const [mode, setMode] = useState('add');
  const [quantity, setQuantity] = useState('');
  const [minimum, setMinimum] = useState(String(item.minimumQty));
  const [reason, setReason] = useState('Delivery received');
  const [notes, setNotes] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  useEffect(() => {
    const node = dialog.current;
    const previousFocus = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    node.showModal();
    return () => { node.close(); document.body.style.overflow = overflow; previousFocus?.focus(); };
  }, []);
  const amount = Number(quantity);
  const delta = mode === 'count' ? amount - current.currentQty : mode === 'remove' ? -amount : amount;
  const after = Number(current.currentQty) + delta;
  const valid = quantity !== '' && Number.isSafeInteger(amount) && amount >= 0 && Number.isSafeInteger(after) && after >= 0 && minimum !== '' && Number.isSafeInteger(Number(minimum)) && Number(minimum) >= 0 && !!reason.trim() && (delta !== 0 || Number(minimum) !== Number(current.minimumQty));
  const changeMode = value => { setMode(value); setQuantity(''); setReason(value === 'add' ? 'Delivery received' : value === 'remove' ? 'Wastage / damage' : 'Physical stock count'); };
  const save = async event => {
    event.preventDefault(); if (!valid || busy || conflict) return;
    setBusy(true); setError('');
    try {
      const { data } = await axios.patch(`${API}/api/auth/admin/stock/${current._id}`, { delta, minimumQty: Number(minimum), expectedQty: current.currentQty, reason: [reason, notes.trim()].filter(Boolean).join(' - ') }, { headers: headers() });
      onSaved(data);
    } catch (e) { setError(e.response?.data?.error || 'Could not save this adjustment. Please try again.'); setConflict(e.response?.status === 409); }
    finally { setBusy(false); }
  };
  const refreshCurrent = async () => {
    setBusy(true);
    try {
      const { data } = await axios.get(`${API}/api/auth/admin/stock`, { headers: headers() });
      const latest = data.find(row => row._id === current._id);
      if (!latest) { setError('This item has been removed. Close this panel and refresh inventory.'); return; }
      setCurrent(latest); setConflict(false); setError('');
    } catch { setError('Could not refresh this item. Please try again.'); }
    finally { setBusy(false); }
  };
  return <dialog ref={dialog} className="stock-dialog" aria-labelledby="stock-dialog-title" onCancel={e => { e.preventDefault(); if (!busy) onClose(); }}>
    <header className="stock-dialog-header"><div><span className="stock-eyebrow">INVENTORY ADJUSTMENT</span><h2 id="stock-dialog-title">Adjust stock</h2></div><button className="btn btn-light stock-icon-button" aria-label="Close adjustment" disabled={busy} onClick={onClose}><FiX /></button></header>
    <div className="stock-dialog-item"><span className="stock-avatar">{initials(current.name)}</span><div><strong>{current.name}</strong><small>{current.category || 'Uncategorized'}</small></div><StockBadge item={current} /></div>
    <form onSubmit={save}>
      <fieldset disabled={busy} className="stock-fieldset">
        <legend className="stock-label">What would you like to do?</legend>
        <div className="stock-mode-switch">{[['add', 'Add stock', FiPlus], ['remove', 'Remove', FiArrowUpRight], ['count', 'Set count', FiSliders]].map(([key, label, Icon]) => <button className={`btn ${mode === key ? 'selected' : ''}`} type="button" key={key} aria-pressed={mode === key} onClick={() => changeMode(key)}><Icon />{label}</button>)}</div>
        <div className="stock-form-grid"><label>{mode === 'count' ? 'Counted quantity' : 'Quantity'}<input aria-label={mode === 'count' ? 'Counted quantity' : 'Quantity'} autoFocus required className="form-control" type="number" min="0" max={mode === 'remove' ? current.currentQty : undefined} step="1" placeholder="0" value={quantity} onChange={e => setQuantity(e.target.value)} /><small>{mode === 'count' ? 'The total you physically counted.' : mode === 'remove' ? 'Units leaving your inventory.' : 'Units received into inventory.'}</small></label><label>Low-stock threshold<input required className="form-control" type="number" min="0" step="1" value={minimum} onChange={e => setMinimum(e.target.value)} /><small>Flag this item at or below this quantity.</small></label></div>
        <div className={`stock-projection ${after < 0 ? 'invalid' : ''}`} aria-live="polite"><div><small>Current stock</small><strong>{number(current.currentQty)} <span>units</span></strong></div><FiArrowRight /><div><small>After adjustment</small><strong>{quantity === '' ? '-' : number(after)} <span>units</span></strong></div></div>
        <label className="stock-label">Reason<select className="form-select" value={reason} onChange={e => setReason(e.target.value)}>{['Delivery received', 'Wastage / damage', 'Physical stock count', 'Threshold update', 'Other adjustment'].map(value => <option key={value}>{value}</option>)}</select></label>
        <label className="stock-label stock-notes">Notes <span>Optional</span><textarea className="form-control" rows={2} maxLength={180} placeholder="Add a delivery reference or explain the adjustment..." value={notes} onChange={e => setNotes(e.target.value)} /></label>
      </fieldset>
      {error && <div className="stock-message error" role="alert"><FiAlertCircle /><div>{error}{conflict && <button className="btn btn-light" type="button" disabled={busy} onClick={refreshCurrent}>Load latest stock</button>}</div></div>}
      {after < 0 && <p className="stock-validation" role="alert">You cannot remove more than the available stock.</p>}
      <div className="stock-dialog-actions"><button className="btn btn-light" type="button" disabled={busy} onClick={onClose}>Cancel</button><button className="btn btn-primary" disabled={!valid || busy || conflict}><FiCheck />{busy ? 'Saving...' : 'Save adjustment'}</button></div>
    </form>
    <section className="stock-history"><h3><FiClock />Recent adjustments</h3><p>Manual changes for this item / latest 10</p>{current.stockHistory?.length ? <ul>{current.stockHistory.slice().reverse().slice(0, 10).map((entry, i) => <li key={entry._id || i}><span className={`stock-history-dot ${entry.delta < 0 ? 'negative' : ''}`} /> <div><strong>{entry.reason}</strong><time>{new Date(entry.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</time></div><b className={entry.delta < 0 ? 'stock-negative' : 'stock-positive'}>{entry.delta > 0 ? '+' : ''}{number(entry.delta)}</b></li>)}</ul> : <div className="stock-history-empty">No manual adjustments recorded yet.</div>}</section>
  </dialog>;
}

export default function AdminStock() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [category, setCategory] = useState('all');
  const [sort, setSort] = useState('priority');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [updated, setUpdated] = useState(null);
  const request = useRef(0);
  const load = useCallback(async () => {
    const sequence = ++request.current;
    setLoading(true); setError('');
    try { const { data } = await axios.get(`${API}/api/auth/admin/stock`, { headers: headers() }); if (sequence === request.current) { setItems(data); setUpdated(new Date()); } }
    catch { if (sequence === request.current) setError('Could not refresh inventory. Please try again.'); }
    finally { if (sequence === request.current) setLoading(false); }
  }, []);
  useEffect(() => { load(); return () => { request.current++; }; }, [load]);
  useEffect(() => { setPage(1); }, [search, filter, category, sort]);
  useEffect(() => { if (success) { const timer = setTimeout(() => setSuccess(''), 6000); return () => clearTimeout(timer); } }, [success]);
  const counts = useMemo(() => items.reduce((total, item) => { total[statusOf(item)]++; total.units += Number(item.currentQty) || 0; return total; }, { healthy: 0, low: 0, out: 0, units: 0 }), [items]);
  const categories = useMemo(() => [...new Set(items.map(item => item.category || 'Uncategorized'))].sort(), [items]);
  const rows = useMemo(() => {
    const priority = { out: 0, low: 1, healthy: 2 };
    return items.filter(item => `${item.name} ${item.category || ''}`.toLowerCase().includes(search.trim().toLowerCase()) && (category === 'all' || (item.category || 'Uncategorized') === category) && (filter === 'all' || (filter === 'attention' ? statusOf(item) !== 'healthy' : statusOf(item) === filter))).sort((a, b) => {
      if (sort === 'quantity') return a.currentQty - b.currentQty || a.name.localeCompare(b.name);
      if (sort === 'name') return a.name.localeCompare(b.name);
      return priority[statusOf(a)] - priority[statusOf(b)] || a.name.localeCompare(b.name);
    });
  }, [items, search, filter, category, sort]);
  const pages = Math.max(1, Math.ceil(rows.length / 10));
  const currentPage = Math.min(page, pages);
  const visible = rows.slice((currentPage - 1) * 10, currentPage * 10);
  const attention = counts.low + counts.out;
  const clear = () => { setSearch(''); setFilter('all'); setCategory('all'); setPage(1); };
  const exportCSV = () => {
    const cell = value => '"' + String(value ?? '').replace(/^[=+@-]/, "'$&").replace(/"/g, '""') + '"';
    const csv = [['Item', 'Category', 'Available units', 'Low-stock threshold', 'Status'], ...rows.map(item => [item.name, item.category, item.currentQty, item.minimumQty, statuses[statusOf(item)]])].map(row => row.map(cell).join(',')).join('\r\n');
    const url = URL.createObjectURL(new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a'); link.href = url; link.download = 'stock-inventory.csv'; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return <div className="container py-4 stock-page">
    <PageHero icon={FiArchive} title="Stock Management" subtitle="Track inventory, review availability and manage stock adjustments.">
      <button className="btn btn-light" disabled={loading || !rows.length} onClick={exportCSV}><FiDownload />Export CSV</button>
      <Link to="/kitchen/menu" className="btn btn-primary"><FiPlus />Manage items</Link>
    </PageHero>
    <div className="stock-metrics" aria-label="Inventory overview">
      {[{ title: 'Total items', value: items.length, hint: `${categories.length} menu categories`, Icon: FiLayers, tone: 'primary' }, { title: 'Available units', value: counts.units, hint: 'Across your entire inventory', Icon: FiArchive, tone: 'neutral' }, { title: 'Low stock', value: counts.low, hint: 'At or below reorder threshold', Icon: FiAlertCircle, tone: 'warning' }, { title: 'Out of stock', value: counts.out, hint: 'Items with no available stock', Icon: FiArrowDownLeft, tone: 'danger' }].map(({ title, value, hint, Icon, tone }) => <article className={`stock-metric ${tone} ${tone === 'primary' ? 'system-featured-card' : ''}`} key={title}><div><span className="kpi-label">{title}</span><span className="stock-metric-icon"><Icon /></span></div><strong className="kpi-value">{loading && !updated ? '-' : number(value)}</strong><small className="kpi-sub">{hint}</small></article>)}
    </div>
    {success && <div className="stock-message success" role="status"><FiCheckCircle /><span>{success}</span><button className="btn btn-light stock-icon-button" aria-label="Dismiss confirmation" onClick={() => setSuccess('')}><FiX /></button></div>}
    {error && <div className="stock-message error" role="alert"><FiAlertCircle /><span>{error}</span><button className="btn btn-light" disabled={loading} onClick={load}>Try again</button></div>}
    {updated && <div className={`stock-health ${attention ? 'attention' : ''}`}><span className="stock-health-icon">{attention ? <FiAlertCircle /> : <FiCheckCircle />}</span><div><strong>{attention ? `${attention} ${attention === 1 ? 'item needs' : 'items need'} your attention` : items.length ? 'Your inventory is in good shape' : 'Ready for your first inventory item'}</strong><p>{attention ? `${counts.out} out of stock and ${counts.low} running low. Review these items before your next service.` : items.length ? 'All items are above their low-stock thresholds.' : 'Add menu items to start tracking stock and availability.'}</p></div>{attention > 0 && <button className="btn btn-light" onClick={() => { setFilter('attention'); setCategory('all'); setSearch(''); }}>Review items<FiArrowRight /></button>}</div>}
    <section className="stock-panel" aria-labelledby="inventory-heading">
      <div className="stock-panel-heading"><div><h2 id="inventory-heading">Inventory <span>{items.length}</span></h2><p>Monitor availability and keep stock levels up to date.</p></div><div className="stock-sync"><span>{loading ? 'Updating...' : updated ? `Updated ${updated.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : 'Not synced'}</span><button className="btn btn-light stock-icon-button" aria-label="Refresh inventory" disabled={loading} onClick={load}><FiRefreshCw className={loading ? 'stock-spin' : ''} /></button></div></div>
      <div className="stock-toolbar"><div className="stock-search"><FiSearch aria-hidden="true" /><input className="form-control" aria-label="Search inventory" placeholder="Search items or categories..." value={search} onChange={e => setSearch(e.target.value)} />{search && <button className="stock-search-clear" aria-label="Clear search" onClick={() => setSearch('')}><FiX /></button>}</div><label className="stock-select"><FiFilter aria-hidden="true" /><select className="form-select" aria-label="Filter by category" value={category} onChange={e => setCategory(e.target.value)}><option value="all">All categories</option>{categories.map(value => <option key={value}>{value}</option>)}</select></label><label className="stock-sort"><span>Sort by</span><select className="form-select" aria-label="Sort inventory" value={sort} onChange={e => setSort(e.target.value)}><option value="priority">Needs attention</option><option value="name">Item name</option><option value="quantity">Lowest quantity</option></select></label></div>
      <div className="stock-filter-row"><div className="stock-tabs" aria-label="Filter by stock status">{[['all', 'All items', items.length], ['healthy', 'In stock', counts.healthy], ['low', 'Low stock', counts.low], ['out', 'Out of stock', counts.out], ...(filter === 'attention' ? [['attention', 'Needs attention', attention]] : [])].map(([key, label, count]) => <button key={key} className={`btn ${filter === key ? 'active' : ''}`} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}<span>{count}</span></button>)}</div>{(search || category !== 'all' || filter !== 'all') && <button className="btn btn-link stock-reset" onClick={clear}><FiX />Clear filters</button>}</div>
      <div className="stock-table-wrap" aria-busy={loading}><table className="stock-table"><thead><tr><th scope="col">Menu item</th><th scope="col">Category</th><th scope="col">Available stock</th><th scope="col">Threshold</th><th scope="col">Status</th><th scope="col"><span className="visually-hidden">Actions</span></th></tr></thead><tbody>
        {loading && !updated ? Array.from({ length: 5 }, (_, i) => <tr key={i} className="stock-skeleton-row"><td colSpan={6}><div className="skeleton" /></td></tr>) : visible.map(item => <tr key={item._id}><td><div className="stock-item-name"><span className={`stock-avatar ${statusOf(item)}`}>{initials(item.name)}</span><div><strong>{item.name}</strong><small>{item.isActive === false ? 'Hidden from menu' : item.category || 'Uncategorized'}</small></div></div></td><td data-label="Category"><span className="stock-category">{item.category || 'Uncategorized'}</span></td><td data-label="Available"><div className={`stock-quantity ${statusOf(item)}`}><strong>{number(item.currentQty)} <small>units</small></strong><span className="stock-level" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, item.currentQty / Math.max(1, Number(item.minimumQty) * 2) * 100))}%` }} /></span></div></td><td data-label="Threshold"><span className="stock-threshold">{number(item.minimumQty)} <small>units</small></span></td><td data-label="Status"><StockBadge item={item} /></td><td className="stock-row-action"><button className="btn btn-light" aria-label={`Adjust stock for ${item.name}`} disabled={loading} onClick={() => setEditing(item)}><FiSliders />Adjust</button></td></tr>)}
      </tbody></table>
      {!loading && !visible.length && <div className="stock-empty"><span><FiArchive /></span><h3>{items.length ? 'No matching items' : 'Your inventory starts here'}</h3><p>{items.length ? 'Try a different search or clear your filters to see more items.' : 'Add your first menu item, then manage its stock from this page.'}</p>{items.length ? <button className="btn btn-light" onClick={clear}>Clear filters</button> : <Link className="btn btn-primary" to="/kitchen/menu"><FiPlus />Add menu items</Link>}</div>}
      </div>
      <footer className="stock-pagination"><p>{rows.length ? <>Showing <strong>{(currentPage - 1) * 10 + 1}-{Math.min(currentPage * 10, rows.length)}</strong> of <strong>{rows.length}</strong> items</> : '0 items'}<span>10 per page</span></p><div><button className="btn btn-light stock-icon-button" aria-label="Previous page" disabled={currentPage === 1 || loading} onClick={() => setPage(currentPage - 1)}><FiChevronLeft /></button><span>Page {currentPage} of {pages}</span><button className="btn btn-light stock-icon-button" aria-label="Next page" disabled={currentPage === pages || loading} onClick={() => setPage(currentPage + 1)}><FiChevronRight /></button></div></footer>
    </section>
    <p className="stock-footnote"><FiClock />Stock reflects menu sales and recorded inventory adjustments. Low-stock thresholds are set per item.</p>
    {editing && <AdjustmentDialog key={editing._id} item={editing} onClose={() => setEditing(null)} onSaved={item => { setItems(rows => rows.map(row => row._id === item._id ? item : row)); setEditing(null); setUpdated(new Date()); setSuccess(`${item.name} updated. Available stock: ${number(item.currentQty)} units.`); }} />}
  </div>;
}
