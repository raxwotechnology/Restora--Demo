import React, { useEffect, useState } from 'react';
import axios from 'axios';
import API_BASE_URL from '../api';
import PageHero from './PageHero';
import { FaSms, FaSave, FaLock, FaCog } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { Panel } from './AdminFinanceUI';
import CustomerBroadcast from './CustomerBroadcast';
import './Insights.css';

const headers = () => ({ Authorization: `Bearer ${localStorage.getItem('token')}` });
const root = `${API_BASE_URL}/api/admin/sms`;
export default function SmsSettings() {
  const [config, setConfig] = useState({ userId: '', senderId: '', apiKey: '', configured: false });
  const [showSettings, setShowSettings] = useState(false);
  const [busy, setBusy] = useState(false), [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    axios.get(`${root}/settings`, { headers: headers() }).then(({ data }) => {
      setConfig({ ...data, apiKey: '' }); setShowSettings(!data.configured);
    }).catch(() => setError('Could not load SMS settings.')).finally(() => setLoading(false));
  }, []);
  const save = async event => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const { data } = await axios.put(`${root}/settings`, config, { headers: headers() });
      setConfig({ ...data, apiKey: '' }); setShowSettings(false); toast.success('SMSLenz settings saved');
    } catch (e) { setError(e.response?.data?.error || 'Could not save settings.'); }
    finally { setBusy(false); }
  };
  return <div className="container py-4 insights-page integration-page">
    <PageHero icon={FaSms} title="Customer SMS" subtitle="Send restaurant announcements and offers to your customer audience with SMSLenz.">
      <button className="btn btn-light" aria-expanded={showSettings} onClick={() => setShowSettings(value => !value)}><FaCog className="me-2" />Gateway settings</button>
    </PageHero>
    {error && <div className="alert alert-danger" role="alert">{error}</div>}
    {showSettings && <Panel className="mb-4" title="SMSLenz gateway" subtitle="One sender account for all customer messages." action={<span className={`finance-badge ${config.configured ? 'completed' : 'pending'}`}>{config.configured ? 'Configured' : 'Setup required'}</span>}>
      <form onSubmit={save}><fieldset className="sms-fieldset" disabled={busy || loading}>
        <div className="row g-3 mb-3">
          <div className="col-md-4"><label className="form-label">SMSLenz user ID<input className="form-control" required value={config.userId} onChange={e => setConfig({ ...config, userId: e.target.value })} /></label></div>
          <div className="col-md-4"><label className="form-label">Approved sender ID<input className="form-control" required value={config.senderId} onChange={e => setConfig({ ...config, senderId: e.target.value })} /></label></div>
          <div className="col-md-4"><label className="form-label">API key<input className="form-control" type="password" autoComplete="new-password" required={!config.configured} value={config.apiKey} placeholder={config.configured ? 'Leave blank to keep saved key' : 'Paste API key'} onChange={e => setConfig({ ...config, apiKey: e.target.value })} /></label></div>
        </div>
        <p className="insight-form-note mb-3"><FaLock />Your API key is stored securely and used for customer campaigns and receipt messages.</p>
        <div className="insight-form-actions"><button className="btn btn-primary"><FaSave />{busy ? 'Saving...' : 'Save gateway settings'}</button></div>
      </fieldset></form>
    </Panel>}
    <CustomerBroadcast configured={config.configured} />
  </div>;
}
