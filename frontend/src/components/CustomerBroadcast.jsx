import React, { useEffect, useMemo, useRef, useState } from 'react';
import axios from 'axios';
import { FaUsers, FaSearch, FaPaperPlane, FaHistory, FaEye, FaRedo } from 'react-icons/fa';
import { toast } from 'react-toastify';
import API_BASE_URL from '../api';
import { Metric, Panel } from './AdminFinanceUI';

const root = `${API_BASE_URL}/api/admin/sms`;
const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });
const statusLabels = { accepted: 'Accepted by SMSLenz', partial: 'Partially accepted', rejected: 'Rejected', unknown: 'Check SMSLenz', sending: 'Submission in progress' };

export default function CustomerBroadcast({ configured }) {
  const [customers, setCustomers] = useState([]), [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true), [loadError, setLoadError] = useState('');
  const [audience, setAudience] = useState('all'), [selected, setSelected] = useState([]);
  const [search, setSearch] = useState(''), [visibleCount, setVisibleCount] = useState(40);
  const [message, setMessage] = useState(''), [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(''), [error, setError] = useState('');
  const sending = useRef(false);
  const load = async () => {
    setLoading(true); setLoadError('');
    try {
      const [people, campaigns] = await Promise.all([axios.get(`${root}/customers`, { headers: headers() }), axios.get(`${root}/campaigns`, { headers: headers() })]);
      setCustomers(people.data); setHistory(campaigns.data);
    } catch { setLoadError('Could not load customer broadcasts. Please retry.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const eligible = useMemo(() => new Set(customers.filter(row => row.smsPhone).map(row => row.smsPhone)).size, [customers]);
  const recipients = useMemo(() => customers.filter(row => audience === 'all' || selected.includes(row._id)), [customers, audience, selected]);
  const recipientCount = new Set(recipients.filter(row => row.smsPhone).map(row => row.smsPhone)).size;
  const filtered = customers.filter(row => `${row.name || ''} ${row.phone || ''}`.toLowerCase().includes(search.toLowerCase()));
  const changeSelection = id => { setSelected(current => current.includes(id) ? current.filter(value => value !== id) : [...current, id]); setPreview(null); };
  const prepare = async event => {
    event.preventDefault(); if (busy) return;
    setBusy('preview'); setError(''); setPreview(null);
    try { const { data } = await axios.post(`${root}/campaigns/preview`, { audience, customerIds: selected, message }, { headers: headers() }); setPreview(data); }
    catch (e) { setError(e.response?.data?.error || 'Could not prepare the broadcast.'); }
    finally { setBusy(''); }
  };
  const send = async () => {
    if (sending.current || !preview) return;
    sending.current = true; setBusy('send'); setError('');
    try {
      const { data } = await axios.post(`${root}/campaigns/${preview.id}/send`, {}, { headers: headers() });
      if (data.status === 'accepted') { toast.success(`SMSLenz accepted the broadcast for ${data.acceptedCount} customers.`); setMessage(''); }
      else setError(data.error || `${statusLabels[data.status] || data.status}. Check campaign history.`);
    } catch (e) { setError(e.response?.data?.error || 'Submission could not be confirmed. Check SMSLenz before creating another broadcast.'); }
    finally { setPreview(null); await load(); setBusy(''); sending.current = false; }
  };

  return <>
    {loadError && <div className="alert alert-danger" role="alert">{loadError} <button className="btn btn-sm btn-light" disabled={loading || !!busy} onClick={load}>Retry</button></div>}
    <div className="finance-metrics three">
      <Metric label="Customer records" value={loading ? '—' : customers.length.toLocaleString()} hint="From your restaurant customer list" icon="people" />
      <Metric label="Reachable customers" value={loading ? '—' : eligible.toLocaleString()} hint="Unique Sri Lankan mobile numbers" icon="phone" tone="featured" />
      <Metric label="Recent broadcasts" value={loading ? '—' : history.length} hint="Latest 50 submissions" icon="chat-dots" />
    </div>
    <Panel title="Customer broadcast" subtitle="Write one message and send it to your customer audience." action={<span className={`finance-badge ${configured ? 'completed' : 'pending'}`}>{configured ? 'Gateway configured' : 'Configure gateway to send'}</span>}>
      <form onSubmit={prepare}>
        <fieldset disabled={!!busy || loading || !!loadError} className="sms-fieldset">
          <legend className="form-label mb-2">Audience</legend>
          <div className="insight-tabs" aria-label="Broadcast audience">
            <button type="button" aria-pressed={audience === 'all'} className={audience === 'all' ? 'active' : ''} onClick={() => { setAudience('all'); setPreview(null); }}><FaUsers />All customers</button>
            <button type="button" aria-pressed={audience === 'selected'} className={audience === 'selected' ? 'active' : ''} onClick={() => { setAudience('selected'); setPreview(null); }}>Selected customers ({selected.length})</button>
          </div>
          {audience === 'selected' && <div className="sms-audience mb-4">
            <div className="d-flex flex-wrap gap-2 mb-3"><label className="form-label flex-grow-1"><span className="visually-hidden">Search customers</span><div className="input-group"><span className="input-group-text"><FaSearch /></span><input className="form-control mt-0" placeholder="Search name or phone" value={search} onChange={e => { setSearch(e.target.value); setVisibleCount(40); }} /></div></label><button type="button" className="btn btn-light btn-sm" onClick={() => { setSelected(current => [...new Set([...current, ...filtered.filter(row => row.smsPhone).map(row => row._id)])]); setPreview(null); }}>Select matching</button><button type="button" className="btn btn-light btn-sm" onClick={() => { setSelected([]); setPreview(null); }}>Clear</button></div>
            <div className="table-responsive sms-customer-list"><table className="finance-table"><thead><tr><th>Select</th><th>Customer</th><th>Mobile number</th></tr></thead><tbody>{filtered.slice(0, visibleCount).map(row => <tr key={row._id}><td><input className="form-check-input" type="checkbox" aria-label={`Select ${row.name || row.phone}`} checked={selected.includes(row._id)} disabled={!row.smsPhone} onChange={() => changeSelection(row._id)} /></td><td>{row.name || 'Customer'}</td><td>{row.smsPhone || row.phone}<small>{!row.smsPhone && 'No valid mobile number'}</small></td></tr>)}</tbody></table>{!filtered.length && <p className="finance-note">No matching customers.</p>}</div>
            {filtered.length > visibleCount && <button type="button" className="btn btn-light btn-sm mt-3" onClick={() => setVisibleCount(count => count + 40)}>Show more customers</button>}
          </div>}
          <p className="finance-note"><strong>{recipientCount.toLocaleString()} unique recipients</strong> in this audience. Duplicate and invalid mobile numbers are skipped.</p>
          <label className="form-label mb-2">Message to customers<textarea className="form-control" required maxLength={1500} rows={6} placeholder="Write your announcement, special offer or restaurant update…" value={message} onChange={e => { setMessage(e.target.value); setPreview(null); }} /></label>
          <p className="insight-form-note text-end mb-3">{message.length}/1500 characters</p>
          <div className="insight-form-actions"><button className="btn btn-primary" disabled={!recipientCount || !message.trim()}><FaEye />{busy === 'preview' ? 'Preparing…' : 'Preview broadcast'}</button><span className="insight-form-note">Review the message and audience before using SMS credits.</span></div>
        </fieldset>
      </form>
      {error && <div className="alert alert-danger mt-3 mb-0" role="alert">{error}</div>}
    </Panel>
    {preview && <Panel className="mt-4" title="Broadcast preview" subtitle={`Send to ${preview.recipientCount.toLocaleString()} unique customers.`} action={<span className="finance-badge">Ready to review</span>}>
      <p className="insight-analysis-text mt-0">{preview.message}</p>
      <p className="finance-note">{preview.totalCustomers} customer records · {preview.invalidCount} invalid numbers skipped · {preview.duplicateCount} duplicate numbers skipped.</p>
      <details className="mb-3"><summary>View recipients{preview.recipientCount > 20 ? ' (first 20)' : ''}</summary><div className="table-responsive mt-2"><table className="finance-table"><thead><tr><th>Customer</th><th>Mobile number</th></tr></thead><tbody>{preview.recipients.map(row => <tr key={row.phone}><td>{row.name}</td><td>{row.phone}</td></tr>)}</tbody></table></div></details>
      <div className="insight-form-actions"><button className="btn btn-primary" disabled={!!busy || !configured} onClick={send}><FaPaperPlane />{busy === 'send' ? 'Sending broadcast…' : `Send to ${preview.recipientCount} customers`}</button><button className="btn btn-light" disabled={!!busy} onClick={() => setPreview(null)}>Edit message</button><span className="insight-form-note">{configured ? 'This preview is valid for 30 minutes.' : 'Save gateway settings to enable sending.'}</span></div>
    </Panel>}
    <Panel className="mt-4" title="Broadcast history" subtitle="Gateway acceptance is shown here; it does not confirm handset delivery." action={<button className="btn btn-sm btn-light" disabled={loading || !!busy} onClick={load}><FaRedo className="me-2" />Refresh</button>}>
      {history.length ? <div className="table-responsive"><table className="finance-table"><thead><tr><th>Submitted</th><th>Audience</th><th>Message</th><th>Recipients</th><th>Status</th></tr></thead><tbody>{history.map(row => <tr key={row._id}><td>{new Date(row.submittedAt || row.createdAt).toLocaleString()}</td><td>{row.audience === 'all' ? 'All customers' : 'Selected customers'}</td><td className="insight-message">{row.message}{row.providerCampaignId && <small>Campaign #{row.providerCampaignId}</small>}</td><td>{row.recipientCount}<small>{row.acceptedCount != null ? `${row.acceptedCount} accepted` : 'Acceptance unconfirmed'}</small></td><td><span className={`finance-badge ${row.status === 'accepted' ? 'completed' : 'pending'}`}>{statusLabels[row.status] || row.status}</span>{row.error && <small>{row.error}</small>}</td></tr>)}</tbody></table></div> : <div className="insight-empty"><span className="icon-tile"><FaHistory /></span><h3>{loading ? 'Loading broadcasts…' : 'No broadcasts yet'}</h3><p>Customer campaigns will appear here after submission.</p></div>}
    </Panel>
  </>;
}
