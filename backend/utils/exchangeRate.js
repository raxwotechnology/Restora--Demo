const axios = require('axios');
const cache = new Map();
async function exchangeRate(base, target) {
  if (!/^[A-Z]{3}$/.test(base) || !/^[A-Z]{3}$/.test(target)) throw new Error('Use a three-letter currency code.');
  if (base === target) return { rate: 1, updatedAt: new Date() };
  let entry = cache.get(base);
  if (!entry || entry.expires < Date.now()) {
    const { data } = await axios.get(`https://open.er-api.com/v6/latest/${base}`, { timeout: 10000 });
    if (data.result !== 'success' || data.base_code !== base || !data.time_last_update_unix || Date.now() - data.time_last_update_unix * 1000 > 3 * 86400000) throw new Error('No current exchange rate is available.');
    entry = { data, expires: Date.now() + 3600000 }; cache.set(base, entry);
  }
  const rate = entry.data.rates[target];
  if (!Number.isFinite(rate) || rate <= 0) throw new Error('This currency is not supported by the rate provider.');
  return { rate, updatedAt: new Date(entry.data.time_last_update_unix * 1000) };
}
module.exports = { exchangeRate };
