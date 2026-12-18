import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import API_BASE_URL from '../api';
import PageHero from './PageHero';
import { FaWallet } from 'react-icons/fa';
import { useTheme } from '../context/ThemeContext';
import { amount, localDate, Metric, Panel, Empty, FinanceChart, FinanceModal } from './AdminFinanceUI';

const endpoint = `${API_BASE_URL}/api/admin/banking`;
const config = () => ({ headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } });
const blankAccount = () => ({ bankName: '', accountName: '', accountNumber: '', branch: '', accountType: 'current', currency: 'LKR', openingBalance: '0' });
const blankTransaction = account => ({ account: account || '', type: 'credit', amount: '', description: '', reference: '', category: '', date: localDate(), status: 'completed', notes: '' });
const errorText = error => error.response?.data?.error || 'Unable to connect. Please try again.';
function exportRows(rows) {
  const cell = value => `"${String(value ?? '').replace(/^[=+@\-\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const csv = [['Date', 'Description', 'Bank', 'Currency', 'Type', 'Amount', 'Status', 'Reference'], ...rows.map(t => [t.date, t.description, t.account?.bankName, t.account?.currency, t.type, t.amount, t.status, t.reference])].map(row => row.map(cell).join(',')).join('\r\n');
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = `bank-transactions-${localDate()}.csv`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function AdminBanking({ transactions = false }) {
  const { chartColors } = useTheme();
  const [params] = useSearchParams();
  const [accounts, setAccounts] = useState([]);
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [accountFilter, setAccountFilter] = useState(params.get('account') || '');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [currency, setCurrency] = useState('LKR');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [banks, ledger] = await Promise.all([axios.get(`${endpoint}/accounts`, config()), axios.get(`${endpoint}/transactions`, config())]);
      setAccounts(banks.data); setEntries(ledger.data);
      setCurrency(current => banks.data.some(a => a.currency === current) ? current : banks.data[0]?.currency || 'LKR');
    } catch (e) { setError(errorText(e)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setAccountFilter(params.get('account') || ''); }, [params]);
  useEffect(() => { setPage(1); }, [query, accountFilter, type, status, from, to, sort]);
  const filtered = useMemo(() => entries.filter(t =>
    (!accountFilter || t.account?._id === accountFilter) && (!type || t.type === type) && (!status || t.status === status) &&
    (!from || t.date >= from) && (!to || t.date <= to) &&
    `${t.description} ${t.reference} ${t.category} ${t.account?.bankName || ''}`.toLowerCase().includes(query.toLowerCase())
  ).sort((a, b) => sort === 'amount' ? b.amount - a.amount : sort === 'oldest' ? a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt) : b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)), [entries, accountFilter, type, status, from, to, query, sort]);
  const currencies = [...new Set(accounts.map(a => a.currency))];
  const selectedAccounts = accounts.filter(a => a.currency === currency);
  const selectedEntries = (transactions ? filtered : entries).filter(t => t.account?.currency === currency);
  const credits = selectedEntries.filter(t => t.type === 'credit' && t.status === 'completed').reduce((sum, t) => sum + Math.round(t.amount * 100), 0) / 100;
  const debits = selectedEntries.filter(t => t.type === 'debit' && t.status === 'completed').reduce((sum, t) => sum + Math.round(t.amount * 100), 0) / 100;
  const balance = selectedAccounts.reduce((sum, a) => sum + Math.round(a.balance * 100), 0) / 100;
  const pages = Math.max(1, Math.ceil(filtered.length / 10));
  const currentPage = Math.min(page, pages);
  const open = (kind, record) => { setModal(kind); setForm(record ? { ...record, ...(kind === 'transaction' ? { account: record.account?._id || '' } : {}) } : kind === 'account' ? blankAccount() : blankTransaction(accountFilter || accounts[0]?._id)); setFormError(''); };
  const change = e => setForm(previous => ({ ...previous, [e.target.name]: e.target.value }));
  const save = async e => {
    e.preventDefault(); if (saving) return; setSaving(true); setFormError('');
    try {
      const url = `${endpoint}/${modal === 'account' ? 'accounts' : 'transactions'}${form._id ? `/${form._id}` : ''}`;
      await axios[form._id ? 'put' : 'post'](url, form, config());
      setModal(null); setNotice(`${modal === 'account' ? 'Bank account' : 'Transaction'} saved.`); await load();
    } catch (err) { setFormError(errorText(err)); }
    finally { setSaving(false); }
  };
  const field = (label, name, inputType = 'text', required = false, wide = false, extra = {}) => <label className={wide ? 'wide' : ''}>{label}{required ? ' *' : ''}<input className="form-control" name={name} type={inputType} value={form[name] ?? ''} onChange={change} required={required} {...extra} /></label>;
  const select = (label, name, options) => <label>{label}<select className="form-select" name={name} value={form[name]} onChange={change} required>{options.map(([value, title]) => <option value={value} key={value}>{title}</option>)}</select></label>;
  return <div className="container py-4 finance-page">
    <PageHero icon={FaWallet} title={transactions ? 'Transactions' : 'Bank Accounts'} subtitle={transactions ? 'Track income, expenses and account activity.' : 'Manage bank accounts and available balances.'}><Link className="btn btn-light" to={transactions ? '/admin/bank' : '/admin/transactions'}>{transactions ? 'Bank accounts' : 'View transactions'}</Link><button className="btn btn-primary" disabled={loading || !!error || (transactions && !accounts.length)} onClick={() => open(transactions ? 'transaction' : 'account')}><i className="bi bi-plus-lg" /> {transactions ? 'Record transaction' : 'Add bank account'}</button></PageHero>
    {notice && <div className="alert alert-success" role="status">{notice}<button className="btn btn-sm float-end" onClick={() => setNotice('')} aria-label="Dismiss notification">×</button></div>}
    {error && <div className="alert alert-danger" role="alert">{error} <button className="btn btn-sm btn-light" onClick={load}>Retry</button></div>}
    {loading ? <div className="finance-panel" role="status">Loading banking data…</div> : !error && <>
      <div className="d-flex justify-content-between align-items-center mb-3"><span className="finance-note">{transactions ? 'Filtered activity · completed entries only in totals' : 'All-time balances · completed entries only'}</span><label className="finance-actions"><span className="finance-note">Summary currency</span><select aria-label="Summary currency" className="form-select form-select-sm" style={{ width: 95 }} value={currency} onChange={e => setCurrency(e.target.value)}>{(currencies.length ? currencies : ['LKR']).map(c => <option key={c}>{c}</option>)}</select></label></div>
      <div className="finance-metrics"><Metric label={transactions ? 'Net movement' : 'Total balance'} value={amount(transactions ? credits - debits : balance, currency)} hint={transactions ? 'Completed credits minus debits' : `Across ${selectedAccounts.length} ${currency} accounts`} tone="featured" /><Metric label="Money in" value={amount(credits, currency)} hint="Completed credits" icon="arrow-down-left" /><Metric label="Money out" value={amount(debits, currency)} hint="Completed debits" icon="arrow-up-right" /><Metric label={transactions ? 'Pending entries' : 'Bank accounts'} value={transactions ? selectedEntries.filter(t => t.status === 'pending').length : accounts.length} hint={transactions ? `${currency} · awaiting completion` : `${currencies.length} currencies managed`} icon={transactions ? 'clock' : 'bank'} /></div>
      {!transactions ? <>
        {accounts.length ? <div className="finance-accounts">{accounts.map(a => <article className="bank-card" key={a._id}><header><h3><i className="bi bi-bank me-2" />{a.bankName}</h3><span className="finance-badge">{a.currency}</span></header><strong className="bank-balance">{amount(a.balance, a.currency)}</strong><small>Current balance</small><div className="account-number">•••• {a.accountNumber.slice(-4)}</div><p>{a.accountName} · {a.accountType}{a.branch ? ` · ${a.branch}` : ''}</p><footer><Link to={`/admin/transactions?account=${a._id}`}>View activity <i className="bi bi-arrow-up-right" /></Link><button className="btn btn-sm btn-light" onClick={() => open('account', a)}>Edit account</button></footer></article>)}</div> : <Panel title="Your bank accounts"><Empty text="Add your first bank account to start tracking balances and transactions." /><button className="btn btn-primary" onClick={() => open('account')}>Add bank account</button></Panel>}
        {!!accounts.length && <div className="finance-grid equal"><Panel title="Account balances" subtitle={`Current position in ${currency}`}><FinanceChart labels={selectedAccounts.map(a => a.bankName + ' · ' + a.accountNumber.slice(-4))} datasets={[{ label: 'Balance', data: selectedAccounts.map(a => a.balance) }]} currency={currency} horizontal /></Panel><Panel title="Money in & out" subtitle={`All-time completed activity · ${currency}`}><FinanceChart labels={['Money in', 'Money out']} datasets={[{ label: 'Amount', data: [credits, debits], backgroundColor: [chartColors[0], chartColors[2]] }]} currency={currency} /></Panel></div>}
        <p className="finance-note">Balances include the opening balance and completed ledger entries. Record bank movements here; existing order payments and expenses are not imported automatically.</p>
      </> : <>
        {!accounts.length && <div className="alert alert-info">Add a <Link to="/admin/bank">bank account</Link> before recording a transaction.</div>}
        <div className="finance-toolbar"><label className="search">Search transactions<input className="form-control" placeholder="Description, reference, bank…" value={query} onChange={e => setQuery(e.target.value)} /></label><label>Bank account<select className="form-select" value={accountFilter} onChange={e => setAccountFilter(e.target.value)}><option value="">All accounts</option>{accounts.map(a => <option key={a._id} value={a._id}>{a.bankName} · {a.accountNumber.slice(-4)} ({a.currency})</option>)}</select></label><label>Direction<select className="form-select" value={type} onChange={e => setType(e.target.value)}><option value="">All directions</option><option value="credit">Money in</option><option value="debit">Money out</option></select></label><label>Status<select className="form-select" value={status} onChange={e => setStatus(e.target.value)}><option value="">All statuses</option>{['completed', 'pending', 'reversed'].map(s => <option key={s}>{s}</option>)}</select></label><label>From<input className="form-control" type="date" value={from} max={to || undefined} onChange={e => setFrom(e.target.value)} /></label><label>To<input className="form-control" type="date" value={to} min={from || undefined} onChange={e => setTo(e.target.value)} /></label><button className="btn btn-light" onClick={() => { setQuery(''); setAccountFilter(''); setType(''); setStatus(''); setFrom(''); setTo(''); }}>Reset</button></div>
        <Panel title="Transaction ledger" subtitle={`${filtered.length} matching entries · amounts shown in each account’s currency`} action={<div className="finance-actions"><select className="form-select form-select-sm" aria-label="Sort transactions" value={sort} onChange={e => setSort(e.target.value)}><option value="newest">Newest first</option><option value="oldest">Oldest first</option><option value="amount">Highest amount</option></select><button className="btn btn-sm btn-light" disabled={!filtered.length} onClick={() => exportRows(filtered)}><i className="bi bi-download" /> Export CSV</button></div>}>
          {filtered.length ? <div className="table-responsive"><table className="finance-table"><thead><tr><th>Date</th><th>Transaction</th><th>Account</th><th>Status</th><th className="text-end">Amount</th><th><span className="visually-hidden">Actions</span></th></tr></thead><tbody>{filtered.slice((currentPage - 1) * 10, currentPage * 10).map(t => <tr key={t._id}><td style={{ whiteSpace: 'nowrap' }}>{t.date}</td><td>{t.description}<small>{t.category || 'Uncategorized'}{t.reference ? ` · ${t.reference}` : ''}</small></td><td>{t.account?.bankName || 'Unavailable'}<small>•••• {t.account?.accountNumber?.slice(-4)}</small></td><td><span className={`finance-badge ${t.status}`}>{t.status}</span></td><td className={`money finance-${t.type}`}>{t.type === 'credit' ? '+' : '−'} {amount(t.amount, t.account?.currency)}<small>{t.type === 'credit' ? 'Money in' : 'Money out'}</small></td><td><button className="btn btn-sm btn-light" onClick={() => open('transaction', t)} aria-label={`Edit ${t.description}`}>Edit</button></td></tr>)}</tbody></table></div> : <Empty text="No transactions match these filters. Record an entry or adjust your filters." />}
          <div className="finance-pagination"><span>Page {currentPage} of {pages}</span><div className="finance-actions"><button className="btn btn-sm btn-light" disabled={currentPage === 1} onClick={() => setPage(currentPage - 1)}>Previous</button><button className="btn btn-sm btn-light" disabled={currentPage === pages} onClick={() => setPage(currentPage + 1)}>Next</button></div></div>
        </Panel>
      </>}
    </>}
    {modal && <FinanceModal title={`${form._id ? 'Edit' : 'Add'} ${modal === 'account' ? 'bank account' : 'transaction'}`} busy={saving} onClose={() => setModal(null)}><form onSubmit={save}><div className="finance-form">
      {modal === 'account' ? <>{field('Bank name', 'bankName', 'text', true, false, { maxLength: 120 })}{field('Account holder', 'accountName', 'text', true, false, { maxLength: 120 })}{field('Account number', 'accountNumber', 'text', true, false, { maxLength: 60 })}{field('Branch', 'branch', 'text', false, false, { maxLength: 120 })}{select('Account type', 'accountType', [['current', 'Current'], ['savings', 'Savings']])}{field('Currency code', 'currency', 'text', true, false, { pattern: '[A-Za-z]{3}', maxLength: 3, disabled: !!form._id })}{field('Opening balance', 'openingBalance', 'number', true, true, { step: '0.01', disabled: !!form._id })}</> : <>{select('Bank account *', 'account', [['', 'Select an account'], ...accounts.map(a => [a._id, `${a.bankName} · ${a.accountNumber.slice(-4)} (${a.currency})`])])}{select('Direction', 'type', [['credit', 'Money in (credit)'], ['debit', 'Money out (debit)']])}{field(`Amount (${accounts.find(a => a._id === form.account)?.currency || 'account currency'})`, 'amount', 'number', true, false, { min: '0.01', step: '0.01', max: '1000000000000' })}{field('Transaction date', 'date', 'date', true)}{field('Description', 'description', 'text', true, true, { maxLength: 240 })}{field('Category', 'category', 'text', false, false, { maxLength: 80 })}{field('Reference', 'reference', 'text', false, false, { maxLength: 120 })}{select('Status', 'status', [['completed', 'Completed'], ['pending', 'Pending'], ['reversed', 'Reversed']])}<label className="wide">Notes<textarea className="form-control" name="notes" value={form.notes} onChange={change} rows={2} maxLength={1000} /></label></>}
      </div><p className="finance-note">{modal === 'account' ? 'Currency and opening balance are fixed after creation. Use a transaction to record later balance adjustments.' : 'Only completed transactions affect the account balance. Mark an entry reversed to remove its effect while keeping the record.'}</p>{formError && <div className="alert alert-danger" role="alert">{formError}</div>}<footer><button type="button" className="btn btn-light" disabled={saving} onClick={() => setModal(null)}>Cancel</button><button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button></footer></form></FinanceModal>}
  </div>;
}
