const CurrencySetting = require('../models/CurrencySetting');
const { exchangeRate } = require('../utils/exchangeRate');
exports.getCurrency = async (req, res) => {
  try { const setting = await CurrencySetting.findOne({}); res.json(setting || { currency: 'USD', symbol: '$', baseCurrency: 'USD', exchangeRate: 1 }); }
  catch { res.status(500).json({ error: 'Failed to load currency' }); }
};
exports.quoteCurrency = async (req, res) => {
  const target = String(req.query.currency || '').trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(target)) return res.status(400).json({ error: 'Enter a three-letter currency code.' });
  try {
    const setting = await CurrencySetting.findOne({});
    const baseCurrency = setting?.baseCurrency || setting?.currency || 'USD';
    const quote = await exchangeRate(baseCurrency, target);
    res.json({ baseCurrency, currency: target, exchangeRate: quote.rate, rateUpdatedAt: quote.updatedAt });
  } catch (e) { res.status(503).json({ error: e.message }); }
};
exports.updateCurrency = async (req, res) => {
  const currency = String(req.body.currency || '').trim().toUpperCase();
  const symbol = String(req.body.symbol || '').trim();
  if (!/^[A-Z]{3}$/.test(currency) || !symbol || symbol.length > 8) return res.status(400).json({ error: 'Enter a valid three-letter currency code and a symbol (up to 8 characters).' });
  try {
    let setting = await CurrencySetting.findOne({});
    const baseCurrency = setting?.baseCurrency || setting?.currency || 'USD';
    const quote = await exchangeRate(baseCurrency, currency);
    if (!setting) setting = new CurrencySetting();
    Object.assign(setting, { baseCurrency, currency, symbol, exchangeRate: quote.rate, rateUpdatedAt: quote.updatedAt });
    await setting.save(); res.json(setting);
  } catch (e) { res.status(503).json({ error: e.response ? 'Rate provider unavailable. Currency was not changed. Try again shortly.' : e.message }); }
};
