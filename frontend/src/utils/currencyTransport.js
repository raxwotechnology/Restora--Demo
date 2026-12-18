import axios from 'axios';
import API from '../api';
import { convertMoney } from './currencyConversion';
// Keep one currency snapshot for the page lifetime, so open forms use the same
// rate for reading and writing. The database always retains base-currency amounts.
const raw = axios.create({ timeout: 10000 });
let snapshot;
let snapshotToken;
const getSnapshot = () => {
  const token = localStorage.getItem('token');
  if (snapshotToken !== token) { snapshot = null; snapshotToken = token; }
  if (!snapshot) snapshot = raw.get(`${process.env.REACT_APP_API_URL || API}/api/auth/settings/currency`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }).then(({ data }) => {
    const rate = data.exchangeRate || 1;
    if (localStorage.getItem('currencyCode') !== data.currency || Number(localStorage.getItem('currencyExchangeRate') || 1) !== rate) localStorage.removeItem('cached_menus');
    localStorage.setItem('currencyExchangeRate', String(rate));
    localStorage.setItem('currencyCode', data.currency);
    localStorage.setItem('currencySymbol', data.symbol);
    return { ...data, exchangeRate: rate };
  }).catch(error => { snapshot = null; throw error; });
  return snapshot;
};
const applies = config => config.url?.includes('/api/auth/') && !/\/(settings|login|signup|printers|db|refresh|generate-key|signup-key|users|user|notifications|forgot|reset)/.test(config.url) && !config.url.includes('/export/');
export async function installCurrencyTransport() {
  window.addEventListener('storage', event => {
    if (['currencyCode', 'currencyExchangeRate'].includes(event.key) && event.oldValue !== event.newValue) window.location.reload();
  });
  axios.interceptors.request.use(async config => {
    if (!localStorage.getItem('token') || !applies(config)) return config;
    const setting = await getSnapshot(); config.currencySnapshot = setting;
    if (config.url.includes('/menu/restock-all')) return config;
    if (config.data instanceof FormData) {
      const form = new FormData();
      for (const [key, value] of config.data.entries()) form.append(key, typeof value === 'string' ? convertMoney(value, 1 / setting.exchangeRate, key) : value);
      config.data = form;
    } else if (config.data && typeof config.data === 'object') config.data = convertMoney(config.data, 1 / setting.exchangeRate);
    return config;
  });
  axios.interceptors.response.use(response => {
    if (response.config.currencySnapshot) response.data = convertMoney(response.data, response.config.currencySnapshot.exchangeRate);
    return response;
  });
  if (localStorage.getItem('token')) await getSnapshot().catch(() => {});
}
