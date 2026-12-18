const test = require('node:test');
const assert = require('node:assert/strict');
const { money, dateOnly } = require('../utils/bankingValidation');

test('money validates precision, sign and unsafe inputs', () => {
  assert.equal(money('100.25', true), 100.25);
  assert.equal(money('-50.10'), -50.1);
  for (const value of [null, undefined, true, [], {}, '', ' ', '1e3', Infinity, '0.001', -1, 0, 'NaN', 1e13]) {
    assert.throws(() => money(value, true));
  }
});
test('transaction dates reject rolled-over dates and timestamps', () => {
  assert.equal(dateOnly('2024-02-29'), '2024-02-29');
  for (const value of ['2025-02-29', '2026-04-31', '2026-13-01', '2026-01-01T12:00:00Z', '', null]) assert.throws(() => dateOnly(value));
});

test('banking routes reject unauthenticated and non-admin requests before database access', async () => {
  const express = require('express');
  const jwt = require('jsonwebtoken');
  const app = express(); app.use(express.json());
  app.use('/banking', require('../routes/bankingRoutes'));
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  try {
    const url = `http://127.0.0.1:${server.address().port}/banking`;
    assert.equal((await fetch(`${url}/accounts`)).status, 401);
    for (const role of ['cashier', 'kitchen']) {
      const token = jwt.sign({ role }, process.env.JWT_SECRET || 'secretkey');
      assert.equal((await fetch(`${url}/transactions`, { headers: { Authorization: `Bearer ${token}` } })).status, 403);
      assert.equal((await fetch(`${url}/accounts`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: '{}' })).status, 403);
    }
  } finally { await new Promise(resolve => server.close(resolve)); }
});

// Run against a disposable database only: BANKING_TEST_MONGO_URI=mongodb://.../banking_test
test('banking API permissions, persistence and balance lifecycle', { skip: !process.env.BANKING_TEST_MONGO_URI }, async () => {
  const mongoose = require('mongoose');
  const express = require('express');
  const jwt = require('jsonwebtoken');
  const app = express(); app.use(express.json());
  app.use('/banking', require('../routes/bankingRoutes'));
  await mongoose.connect(process.env.BANKING_TEST_MONGO_URI);
  const server = app.listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}/banking`;
  const token = role => jwt.sign({ id: 'test-admin', role }, process.env.JWT_SECRET || 'secretkey');
  async function request(path, method = 'GET', body, role = 'admin') {
    const response = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(role ? { Authorization: `Bearer ${token(role)}` } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
    return { status: response.status, data: await response.json() };
  }
  try {
    assert.equal((await request('/accounts', 'GET', null, null)).status, 401);
    assert.equal((await request('/accounts', 'GET', null, 'cashier')).status, 403);
    assert.equal((await request('/transactions', 'POST', {}, 'kitchen')).status, 403);
    const details = { bankName: 'Test bank', accountName: 'Cafe', accountNumber: '000123', currency: 'LKR', accountType: 'current', openingBalance: '100.10' };
    const account = await request('/accounts', 'POST', details);
    assert.equal(account.status, 201);
    const id = account.data._id;
    await require('../models/BankAccount').init();
    assert.equal((await request('/accounts', 'POST', details)).status, 409);
    const other = await request('/accounts', 'POST', { ...details, accountNumber: '456', openingBalance: 0 });
    const balance = async accountId => (await request('/accounts')).data.find(a => a._id === accountId).balance;
    let body = { account: id, type: 'credit', amount: '25.20', description: 'Deposit', date: '2026-10-07', status: 'pending' };
    const entry = await request('/transactions', 'POST', body);
    assert.equal(entry.status, 201);
    assert.equal(await balance(id), 100.1);
    body.status = 'completed';
    assert.equal((await request(`/transactions/${entry.data._id}`, 'PUT', body)).status, 200);
    assert.equal(await balance(id), 125.3);
    body.type = 'debit'; body.amount = '10.10';
    await request(`/transactions/${entry.data._id}`, 'PUT', body);
    assert.equal(await balance(id), 90);
    body.account = other.data._id;
    await request(`/transactions/${entry.data._id}`, 'PUT', body);
    assert.equal(await balance(id), 100.1);
    assert.equal(await balance(other.data._id), -10.1);
    body.status = 'reversed';
    await request(`/transactions/${entry.data._id}`, 'PUT', body);
    assert.equal(await balance(other.data._id), 0);
    assert.equal((await request('/transactions', 'POST', { ...body, amount: -1 })).status, 400);
    assert.equal((await request('/transactions', 'POST', { ...body, date: '2026-02-30' })).status, 400);
    assert.equal((await request('/transactions', 'POST', { ...body, account: new mongoose.Types.ObjectId().toString() })).status, 400);
    assert.equal((await request('/accounts/bad-id', 'PUT', details)).status, 400);
    await request(`/accounts/${id}`, 'PUT', { ...details, currency: 'USD', openingBalance: 9999 });
    const saved = (await request('/accounts')).data.find(a => a._id === id);
    assert.equal(saved.currency, 'LKR'); assert.equal(saved.openingBalance, 100.1);
    assert.equal((await request('/transactions')).data[0].account.bankName, 'Test bank');
  } finally {
    await new Promise(resolve => server.close(resolve));
    await mongoose.disconnect();
  }
});
