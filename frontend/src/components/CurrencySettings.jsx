import React, { useEffect, useState } from "react";
import axios from "axios";
import API_BASE_URL from "../api.js";
import PageHero from "./PageHero";
import { FaDollarSign as HeroIcon } from "react-icons/fa";
import { notify } from "../utils/dialogs";

const CurrencySettings = () => {
  const [currency, setCurrency] = useState("USD");
  const [symbol, setSymbol] = useState("$");

  const [current, setCurrent] = useState(null);
  const [saving, setSaving] = useState(false);
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState('');
  const [quoting, setQuoting] = useState(false);
  const common = [['LKR', 'Rs.'], ['USD', '$'], ['EUR', '€'], ['GBP', '£'], ['INR', '₹'], ['AUD', 'A$'], ['AED', 'د.إ']];
  const fetchQuote = async () => {
    if (!/^[A-Z]{3}$/.test(currency)) return;
    setQuoting(true); setQuoteError('');
    try { const { data } = await axios.get(`${API_BASE_URL}/api/auth/settings/currency/quote`, { params: { currency }, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }); setQuote(data); }
    catch (e) { setQuote(null); setQuoteError(e.response?.data?.error || 'Rate unavailable.'); }
    finally { setQuoting(false); }
  };

  // Load current settings
  useEffect(() => {
    const fetchCurrency = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`${API_BASE_URL}/api/auth/settings/currency`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        setCurrent(res.data);
        setCurrency(res.data.currency || "USD");
        setSymbol(res.data.symbol || "$");
      } catch (err) {
        console.error("Failed to load currency:", err.message);
        notify("Failed to load currency. Default $ will be used.");
      }
    };

    fetchCurrency();
  }, []);

  // Save updated currency
  const handleSave = async () => {
    setSaving(true);
    try {
      const token = localStorage.getItem("token");
      const { data } = await axios.put(
        `${API_BASE_URL}/api/auth/settings/currency`,
        { currency, symbol },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      // ✅ Show success message
      notify("Currency updated successfully!");

      // ✅ Update currency in localStorage too
      localStorage.setItem("currencySymbol", data.symbol);
      localStorage.setItem("currencyCode", data.currency);
      localStorage.removeItem("cached_menus");
      window.location.reload();

    } catch (err) {
      console.error("Update failed:", err.response?.data || err.message);
      notify(err.response?.data?.error || "Failed to update currency");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container my-5" style={{ maxWidth: 500 }}>
      <PageHero icon={HeroIcon} title="Currency Settings" subtitle="Convert prices and reports using the latest available daily exchange rate" />

      <div className="alert alert-info">{current ? <>Base currency: <strong>{current.baseCurrency || current.currency}</strong><br />1 {current.baseCurrency || current.currency} = {current.exchangeRate || 1} {current.currency}{current.rateUpdatedAt && <><br />Rate published: {new Date(current.rateUpdatedAt).toLocaleString()}</>}</> : 'Loading currency settings...'}</div>
      <p className="text-muted">Saving fetches the latest daily rate and converts displayed prices, reports and bill amounts. Stored records keep their base currency. Bank accounts retain their own currencies. Save again to refresh the rate.</p>
      <div className="mb-3">
        <label className="form-label fw-semibold">Currency Code</label>
        <input
          type="text"
          value={currency}
          maxLength={3}
          onChange={(e) => { setCurrency(e.target.value.toUpperCase()); setQuote(null); }}
          placeholder="e.g., LKR"
          className="form-control"
        />
        <div className="d-flex flex-wrap gap-2 mt-2">{common.map(([code, mark]) => <button type="button" className={`btn btn-sm ${currency === code ? 'btn-primary' : 'btn-outline-secondary'}`} key={code} onClick={() => { setCurrency(code); setSymbol(mark); setQuote(null); }}>{code}</button>)}</div>
      </div>

      <button type="button" className="btn btn-outline-secondary mb-3" onClick={fetchQuote} disabled={quoting || !/^[A-Z]{3}$/.test(currency)}>{quoting ? 'Checking rate…' : 'Preview live exchange rate'}</button>
      {quoteError && <div className="alert alert-warning">{quoteError}</div>}
      {quote && <div className="alert alert-info"><strong>1 {quote.baseCurrency} = {Number(quote.exchangeRate).toLocaleString(undefined, { maximumFractionDigits: 6 })} {quote.currency}</strong><br />Example: 1,000 {quote.baseCurrency} ≈ {(1000 * quote.exchangeRate).toLocaleString(undefined, { maximumFractionDigits: 2 })} {quote.currency}<br /><small>Rate date: {new Date(quote.rateUpdatedAt).toLocaleDateString()}</small></div>}

      <div className="mb-4">
        <label className="form-label fw-semibold">Symbol</label>
        <input
          type="text"
          value={symbol}
          onChange={(e) => setSymbol(e.target.value)}
          placeholder="e.g., $ or Rs."
          className="form-control"
        />
      </div>

      <button
        className="btn btn-primary fw-bold"
        disabled={saving || !current || !/^[A-Z]{3}$/.test(currency) || !symbol.trim()}
        onClick={handleSave}
      >
        {saving ? "Fetching rate..." : "Convert & save currency"}
      </button>
      <p className="small mt-3"><a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates by ExchangeRate-API</a> ? Updated daily</p>
    </div>
  );
};

export default CurrencySettings;
