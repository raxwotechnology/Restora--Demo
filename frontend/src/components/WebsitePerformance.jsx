import React, { useState } from 'react';
import axios from 'axios';
import API_BASE_URL from '../api';
import PageHero from './PageHero';
import { FaTachometerAlt, FaGlobe, FaPlay } from 'react-icons/fa';
import { Metric, Panel } from './AdminFinanceUI';
import './Insights.css';
import AiAnalysis from './AiAnalysis';

export default function WebsitePerformance() {
  const [url, setUrl] = useState(''), [apiKey, setApiKey] = useState(''), [strategy, setStrategy] = useState('mobile');
  const [result, setResult] = useState(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const run = async e => {
    e.preventDefault(); setBusy(true); setError('');
    try { const { data } = await axios.post(`${API_BASE_URL}/api/admin/insights/performance`, { url, apiKey, strategy }, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }); setResult(data); }
    catch (e) { setError(e.response?.data?.error || 'Website analysis failed.'); }
    finally { setBusy(false); }
  };
  return <div className="container py-4 insights-page"><PageHero icon={FaTachometerAlt} title="Website Performance" subtitle="Run a live Google PageSpeed audit for your public restaurant website." />
    <Panel title="Website audit" subtitle="Check the experience customers get when they visit your site." action={<span className="finance-badge">Google PageSpeed</span>}><form onSubmit={run}><div className="row g-3 mb-4"><div className="col-lg-5"><label className="form-label">Website URL<input className="form-control" type="url" required placeholder="https://yourrestaurant.com" value={url} onChange={e => setUrl(e.target.value)} /></label></div><div className="col-lg-4 col-md-8"><label className="form-label">PageSpeed API key <span className="text-muted fw-normal">(optional)</span><input className="form-control" type="password" placeholder="Paste your API key" autoComplete="off" value={apiKey} onChange={e => setApiKey(e.target.value)} /></label></div><div className="col-lg-3 col-md-4"><label className="form-label">Device<select className="form-select" value={strategy} onChange={e => setStrategy(e.target.value)}><option value="mobile">Mobile</option><option value="desktop">Desktop</option></select></label></div></div><div className="insight-form-actions"><button className="btn btn-primary" disabled={busy}><FaPlay />{busy ? 'Auditing…' : 'Run audit'}</button><span className="insight-form-note">Audits can take up to a minute. Your API key is not saved.</span></div></form></Panel>
    {error && <div className="alert alert-danger mt-3">{error}</div>}
    {result ? <><div className="finance-metrics mt-4">{Object.entries(result.scores).map(([name, score]) => <Metric key={name} label={name.replace('-', ' ')} value={`${score} / 100`} icon={({ performance: 'speedometer2', accessibility: 'person-check', seo: 'search', 'best-practices': 'shield-check' })[name] || 'check-circle'} hint={score >= 90 ? 'Good' : score >= 50 ? 'Needs improvement' : 'Needs attention'} tone={name === 'performance' ? 'featured' : ''} />)}</div><Panel title="Loading metrics" subtitle="Key measurements from your latest audit." action={<span className="finance-badge">{result.strategy}</span>}><div className="insight-detail-grid">{Object.entries(result.metrics).map(([key, value]) => <div className="insight-detail" key={key}><small>{({ fcp: 'First contentful paint', lcp: 'Largest contentful paint', cls: 'Cumulative layout shift', tbt: 'Total blocking time' })[key] || key.toUpperCase()}</small><strong>{value || 'Unavailable'}</strong></div>)}</div></Panel><Panel className="mt-4" title="Priority improvements" subtitle="Focus on these opportunities to improve your website.">{result.audits.length ? <ol className="insight-recommendations">{result.audits.map((item, index) => <li key={index}><strong>{item.title}</strong>{item.savingsMs > 0 && <span> · approximately {item.savingsMs} ms potential savings</span>}</li>)}</ol> : <p className="insight-form-note">No major performance opportunities were reported.</p>}<p className="finance-note mb-0">Audited {new Date(result.fetchedAt).toLocaleString()} · {result.strategy}</p></Panel><AiAnalysis title="AI performance analysis" context={{ website: result.url, device: result.strategy, scores: result.scores, metrics: result.metrics, opportunities: result.audits }} /></> : <div className="insight-panel mt-4"><div className="insight-empty" role="status"><span className="icon-tile"><FaGlobe /></span><h3>{busy ? 'Checking your website' : 'Ready for your first audit'}</h3><p>{busy ? 'We are checking page speed, accessibility and search performance. Results will appear here.' : 'Enter your public website URL above to see performance scores and recommendations.'}</p></div></div>}
  </div>;
}
