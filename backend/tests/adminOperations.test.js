const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const { reportRange, localDate } = require('../utils/reportRange');
const { convertMoney } = require('../../frontend/src/utils/currencyConversion');
const response = () => ({ code: 200, status(code) { this.code = code; return this; }, json(data) { this.data = data; } });
function controller(file, dependencies) {
  const context = { exports: {}, require: name => dependencies[name], Date, Number, String };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../controllers', file), 'utf8'), context);
  return context.exports;
}
test('single-day reports include exactly the Sri Lankan calendar day', () => {
  const r = reportRange({ startDate: '2026-10-08', endDate: '2026-10-08' });
  assert.equal(r.start.toISOString(), '2026-10-07T18:30:00.000Z');
  assert.equal(r.end.toISOString(), '2026-10-08T18:29:59.999Z');
  assert.equal(localDate(r.start), '2026-10-08');
  assert.equal(localDate(r.end), '2026-10-08');
});
test('date ranges validate reversed, impossible and excessive dates; legacy months still work', () => {
  for (const q of [{ startDate: '2026-02-30', endDate: '2026-03-02' }, { startDate: '2026-10-09', endDate: '2026-10-08' }, { startDate: '2020-01-01', endDate: '2026-01-01' }, { month: '13', year: '2026' }]) assert.throws(() => reportRange(q));
  assert.equal(reportRange({ month: '2', year: '2024' }).endDate, '2024-02-29');
  assert.equal(reportRange({ startDate: '2026-09-30', endDate: '2026-10-02' }).startDate, '2026-09-30');
});
test('conversion scales money and report series while preserving stock, counts and percentages', () => {
  const input = { items: [{ price: 100, quantity: 3, currentQty: 7 }], totalCount: 20, totalPages: 2, dineInCharge: 10, charge: 50, unitPrice: 20, monthlyIncome: { '2026-10-08': 100 }, income: [100, 200], orderCounts: [1, 2], payment: { cash: 120, changeDue: 20, cardLast4: '0123' }, basicSalary: '1000', otHours: 3 };
  const result = convertMoney(input, 0.5);
  assert.equal(result.items[0].price, 50); assert.equal(result.items[0].quantity, 3); assert.equal(result.items[0].currentQty, 7);
  assert.equal(result.charge, 25); assert.equal(result.unitPrice, 10); assert.equal(result.totalCount, 20); assert.equal(result.totalPages, 2); assert.equal(result.dineInCharge, 10);
  assert.equal(result.monthlyIncome['2026-10-08'], 50); assert.deepEqual(result.income, [50, 100]); assert.deepEqual(result.orderCounts, [1, 2]);
  assert.equal(result.payment.cash, 60); assert.equal(result.payment.cardLast4, '0123'); assert.equal(result.basicSalary, '500'); assert.equal(result.otHours, 3);
  assert.deepEqual(convertMoney(result, 2), input); assert.equal(input.items[0].price, 100);
});
test('stock adjustment refuses negative stock and guards against concurrent sales', async () => {
  let call;
  const api = controller('stockController.js', { mongoose: { isValidObjectId: () => true }, '../models/Menu': { findOneAndUpdate: (filter, update) => { call = { filter, update }; return { select: async () => null }; } } });
  let res = response();
  await api.adjust({ params: { id: 'item' }, body: { delta: -6, expectedQty: 5, minimumQty: 1, reason: 'Wastage' } }, res);
  assert.equal(res.code, 400); assert.equal(call, undefined);
  res = response();
  await api.adjust({ user: { id: 'admin' }, params: { id: 'item' }, body: { delta: -2, expectedQty: 5, minimumQty: 3, reason: 'Wastage' } }, res);
  assert.equal(res.code, 409); assert.equal(call.filter.currentQty, 5); assert.equal(call.update.$set.currentQty, 3); assert.equal(call.update.$set.menuStatus, 'Low Stock'); assert.equal(call.update.$push.stockHistory.$each[0].reason, 'Wastage');
});
test('currency conversion retains the original base and refuses unavailable rates without saving', async () => {
  let saved = 0; const setting = { currency: 'LKR', save: async () => { saved++; } };
  let unavailable = false;
  const api = controller('currencyController.js', { '../models/CurrencySetting': { findOne: async () => setting }, '../utils/exchangeRate': { exchangeRate: async (base, target) => { assert.equal(base, 'LKR'); if (unavailable) throw new Error('Unavailable'); return { rate: target === 'USD' ? 0.003 : 0.0025, updatedAt: new Date() }; } } });
  let res = response(); await api.updateCurrency({ body: { currency: 'USD', symbol: '$' } }, res);
  assert.equal(res.code, 200); assert.equal(setting.baseCurrency, 'LKR'); assert.equal(setting.exchangeRate, 0.003);
  res = response(); await api.updateCurrency({ body: { currency: 'EUR', symbol: 'EUR' } }, res);
  assert.equal(setting.baseCurrency, 'LKR'); assert.equal(setting.exchangeRate, 0.0025);
  unavailable = true; res = response(); await api.updateCurrency({ body: { currency: 'GBP', symbol: 'GBP' } }, res);
  assert.equal(res.code, 503); assert.equal(saved, 2); assert.equal(setting.currency, 'EUR');
});
test('bill text and visibility settings are validated and saved together', async () => {
  let saved; const setting = { name: 'Cafe', save: async function () { saved = this; } };
  const api = controller('restaurantController.js', { '../models/RestaurantSetting': { findOne: async () => setting } });
  let res = response(); await api.updateRestaurantSetting({ body: { receiptHeader: 'Welcome', receiptFooter: '', receiptShowLogo: false } }, res);
  assert.equal(res.code, 200); assert.equal(saved.receiptHeader, 'Welcome'); assert.equal(saved.receiptFooter, ''); assert.equal(saved.receiptShowLogo, false);
  saved = null; res = response(); await api.updateRestaurantSetting({ body: { receiptFooter: 'x'.repeat(301) } }, res);
  assert.equal(res.code, 400); assert.equal(saved, null);
});
