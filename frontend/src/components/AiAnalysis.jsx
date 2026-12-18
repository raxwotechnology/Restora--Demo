import React, { useState } from 'react';
import axios from 'axios';
import API_BASE_URL from '../api';
import { Panel } from './AdminFinanceUI';
import { FaMagic } from 'react-icons/fa';

export default function AiAnalysis({ context, title = 'AI analysis' }) {
  const [analysis, setAnalysis] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true); setError('');
    try { const { data } = await axios.post(`${API_BASE_URL}/api/admin/insights/explain`, { context }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }); setAnalysis(data.analysis); }
    catch (e) { setError(e.response?.data?.error || 'AI analysis failed.'); }
    finally { setBusy(false); }
  };
  return <Panel className="mt-4" title={title} subtitle="Turn these results into practical next steps." action={<button className="btn btn-outline-secondary btn-sm" disabled={busy} onClick={run}><FaMagic className="me-2" />{busy ? 'Analysing…' : 'Analyse results'}</button>}>{error && <div className="alert alert-danger mb-0" role="alert">{error}</div>}{analysis ? <p className="insight-analysis-text">{analysis}</p> : !error && <p className="insight-form-note">Generate an explanation of the current metrics and recommendations for your restaurant.</p>}</Panel>;
}
