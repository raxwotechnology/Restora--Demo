import React, { useEffect, useState } from 'react';
import axios from 'axios';
import { Link } from 'react-router-dom';
import { FaFileInvoice } from 'react-icons/fa';
import { toast } from 'react-toastify';
import API_BASE_URL from '../api';
import PageHero from './PageHero';
import PageSkeleton from './Skeleton';
import ReceiptBranding, { BILL_DEFAULTS, billSettings } from './ReceiptBranding';
import { notifySettingsUpdated } from '../utils/updateFavicon';
import './BillCustomization.css';
const fields = [['receiptTitle', 'Receipt title', 60, 'e.g. Sales receipt'], ['receiptTaxNumber', 'Tax registration number', 80, 'Your registered tax number'], ['receiptWebsite', 'Website or social handle', 120, 'e.g. www.yourrestaurant.com'], ['receiptHeader', 'Header message', 120, 'A greeting or additional business details'], ['receiptFooter', 'Footer message', 300, 'Thank your customers or include your return policy']];
const visibility = [['receiptShowLogo', 'Restaurant logo'], ['receiptShowAddress', 'Address'], ['receiptShowPhone', 'Phone number'], ['receiptShowEmail', 'Email address'], ['receiptShowCustomer', 'Customer details'], ['receiptShowPayment', 'Payment details']];
export default function BillCustomization() {
  const [restaurant, setRestaurant] = useState({});
  const [draft, setDraft] = useState(BILL_DEFAULTS);
  const [saved, setSaved] = useState(BILL_DEFAULTS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const load = async () => {
    setLoading(true); setError('');
    try {
      const { data } = await axios.get(`${API_BASE_URL}/api/auth/settings/restaurant`);
      setRestaurant(data); setDraft(billSettings(data)); setSaved(billSettings(data));
    } catch { setError('Unable to load bill settings. Please retry.'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const save = async e => {
    e.preventDefault(); setSaving(true);
    try {
      const { data } = await axios.put(`${API_BASE_URL}/api/auth/settings/restaurant`, draft, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
      const next = billSettings(data); setDraft(next); setSaved(next); setRestaurant(data);
      notifySettingsUpdated(); toast.success('Bill customization saved');
    } catch (e) { toast.error(e.response?.data?.error || 'Unable to save bill settings. Your draft is still available.'); }
    finally { setSaving(false); }
  };
  if (loading) return <PageSkeleton kpis={0} rows={5} cols={2} />;
  const symbol = localStorage.getItem('currencySymbol') || 'Rs.';
  return <div className="container py-4 bill-settings-page">
    <PageHero icon={FaFileInvoice} title="Bill Customization" subtitle="Personalize customer receipts and preview your changes before saving." />
    {error ? <div className="alert alert-danger" role="alert">{error} <button className="btn btn-sm btn-outline-secondary" onClick={load}>Retry</button></div> : <div className="bill-editor-grid">
      <form className="card p-4" onSubmit={save}>
        <fieldset disabled={saving}>
          <legend className="h5">Receipt content</legend>
          <p className="text-muted small">Restaurant details and the logo come from <Link to="/admin/restaurant-settings">Restaurant Settings</Link>.</p>
          {fields.map(([key, label, max, placeholder]) => <div className="mb-3" key={key}>
            <label className="form-label" htmlFor={key}>{label}</label>
            {key === 'receiptFooter' || key === 'receiptHeader' ? <textarea id={key} className="form-control" rows={3} maxLength={max} value={draft[key]} placeholder={placeholder} onChange={e => setDraft({ ...draft, [key]: e.target.value })} /> : <input id={key} className="form-control" maxLength={max} value={draft[key]} placeholder={placeholder} onChange={e => setDraft({ ...draft, [key]: e.target.value })} />}
            <small className="text-muted">{draft[key].length}/{max} characters</small>
          </div>)}
          <h3 className="h6 mt-4">Layout and visibility</h3>
          <label className="form-label" htmlFor="receiptAlignment">Header alignment</label>
          <select id="receiptAlignment" className="form-select mb-3" value={draft.receiptAlignment} onChange={e => setDraft({ ...draft, receiptAlignment: e.target.value })}><option value="center">Centered</option><option value="left">Left aligned</option></select>
          <div className="row g-3 mb-3"><div className="col-sm-6"><label className="form-label" htmlFor="receiptPaperWidth">Paper width</label><select id="receiptPaperWidth" className="form-select" value={draft.receiptPaperWidth} onChange={e => setDraft({ ...draft, receiptPaperWidth: Number(e.target.value) })}><option value={58}>58 mm thermal</option><option value={80}>80 mm thermal</option></select></div><div className="col-sm-6"><label className="form-label" htmlFor="receiptFontSize">Text size</label><select id="receiptFontSize" className="form-select" value={draft.receiptFontSize} onChange={e => setDraft({ ...draft, receiptFontSize: Number(e.target.value) })}>{[10,11,12,13,14,15,16,17,18].map(size => <option key={size} value={size}>{size} px</option>)}</select></div></div>
          <div className="bill-visibility">{visibility.map(([key, label]) => <label className="form-check" key={key}><input className="form-check-input" type="checkbox" checked={draft[key]} onChange={e => setDraft({ ...draft, [key]: e.target.checked })} />{label}</label>)}</div>
          <div className="d-flex flex-wrap gap-2 border-top pt-3 mt-4">
            <button className="btn btn-primary" disabled={!dirty || saving}>{saving ? 'Saving...' : 'Save bill settings'}</button>
            <button className="btn btn-outline-secondary" type="button" disabled={!dirty} onClick={() => setDraft(saved)}>Discard changes</button>
            <button className="btn btn-light" type="button" onClick={() => setDraft({ ...BILL_DEFAULTS })}>Restore defaults</button>
          </div>
          <p className="small text-muted mt-2 mb-0" role="status">{dirty ? 'Unsaved changes. Preview shows your draft.' : 'Saved settings. Changes apply to customer bills, printouts and receipt PDFs.'}</p>
        </fieldset>
      </form>
      <aside className="bill-preview-panel">
        <div className="d-flex align-items-center justify-content-between mb-3"><h2 className="h6 mb-0">Live preview</h2><span className="badge bg-secondary">Sample bill</span></div>
        <div className="bill-preview-paper" style={{ maxWidth: draft.receiptPaperWidth === 58 ? 230 : 320, fontSize: draft.receiptFontSize }} aria-label="Bill preview">
          <ReceiptBranding settings={{ ...restaurant, ...draft }} />
          <hr /><p className="bill-preview-token">DAILY TOKEN #: #12</p>
          <div className="bill-preview-row"><span>Invoice</span><span>PREVIEW-0012</span></div>
          <div className="bill-preview-row"><span>Order type</span><span>Dine-in</span></div>{draft.receiptShowCustomer && <div className="bill-preview-row"><span>Customer</span><span>Sample guest</span></div>}<hr />
          <div className="bill-preview-row"><strong>Item / Qty</strong><strong>Amount</strong></div>
          <div className="bill-preview-row"><span>Rice & curry x 2</span><span>{symbol} 2,400.00</span></div>
          <div className="bill-preview-row"><span>Fresh juice x 1</span><span>{symbol} 600.00</span></div><hr />
          <div className="bill-preview-row"><strong>Total</strong><strong>{symbol} 3,000.00</strong></div>
          {draft.receiptShowPayment && <div className="bill-preview-row"><span>Paid by cash</span><span>{symbol} 3,000.00</span></div>}
          <p className="bill-preview-footer">{draft.receiptFooter}</p>
        </div>
        <p className="small text-muted mt-3">Sample amounts only. Set the matching paper width in your printer settings. Receipt colors stay black and white for clear printing.</p>
      </aside>
    </div>}
  </div>;
}
