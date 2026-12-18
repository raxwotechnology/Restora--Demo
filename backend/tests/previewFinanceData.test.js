const test = require('node:test');
const assert = require('node:assert/strict');
const { buildFinancePreview, dateKey } = require('../utils/previewFinanceData');
const id = '507f1f77bcf86cd799439011';
const context = { now: new Date('2026-10-06T18:35:00Z'), users: [{ _id: id, role: 'admin' }, { _id: '507f1f77bcf86cd799439012', role: 'cashier' }], menus: [{ _id: id, name: 'Rice', price: 1000, cost: 500 }], suppliers: [{ _id: id }], employees: [{ _id: id, name: 'Waiter', role: 'Waiter' }], currency: 'LKR', servicePercent: 10 };
test('preview uses Colombo date, stable IDs, current users and valid model records', async () => {
  const rows = buildFinancePreview(context);
  assert.equal(dateKey(context.now), '2026-10-07');
  assert.deepEqual(rows, buildFinancePreview(context));
  assert.equal(rows.BankAccount.length, 3);
  assert.equal(rows.BankTransaction.length, 90);
  assert.deepEqual(new Set(rows.BankTransaction.map(t => t.status)), new Set(['completed', 'pending', 'reversed']));
  for (const order of rows.Order) {
    assert.equal(String(order.cashierId), context.users[1]._id);
    assert.equal(dateKey(order.createdAt), '2026-10-07');
    assert(order.createdAt <= context.now);
    assert.equal(order.payment.totalPaid, order.totalPrice);
  }
  for (const [name, records] of Object.entries(rows)) {
    const Model = require(`../models/${name}`);
    for (const row of records) await new Model(row).validate();
  }
  assert.equal(rows.User, undefined);
  assert.equal(rows.Menu, undefined);
});
test('next-day updates reuse bank accounts and overlapping ledger entries', () => {
  const first = buildFinancePreview(context);
  const next = buildFinancePreview({ ...context, now: new Date('2026-10-07T18:35:00Z') });
  assert.deepEqual(first.BankAccount.map(a => a._id), next.BankAccount.map(a => a._id));
  const ids = new Set(first.BankTransaction.map(t => t._id));
  assert.equal(next.BankTransaction.filter(t => ids.has(t._id)).length, 87);
});
