const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeSmsPhone, buildSmsAudience, bulkOutcome } = require('../utils/smsAudience');

test('broadcast audience normalizes Sri Lankan numbers and excludes invalid and duplicate contacts', () => {
  for (const phone of ['0771234567', '+94 77 123 4567', '94771234567', '0094771234567', '(077) 123-4567']) assert.equal(normalizeSmsPhone(phone), '+94771234567');
  for (const phone of ['', 'N/A', '0112345678', '+9477oops567', '077123456789', null]) assert.equal(normalizeSmsPhone(phone), null);
  const result = buildSmsAudience([{ _id: 'a', phone: '0771234567' }, { _id: 'b', phone: '+94771234567' }, { _id: 'c', phone: 'bad' }, { _id: 'd', phone: '0717654321' }]);
  assert.deepEqual(result.recipients.map(row => row.phone), ['+94771234567', '+94717654321']);
  assert.equal(result.invalid, 1); assert.equal(result.duplicates, 1); assert.equal(result.totalCustomers, 4);
});

test('provider responses distinguish acceptance, partial results, rejection and uncertainty', () => {
  assert.deepEqual(bulkOutcome({ success: true, data: { status: 'success', no_of_recipients: 2 } }, 2), { status: 'accepted', acceptedCount: 2 });
  assert.deepEqual(bulkOutcome({ success: true, data: { status: 'success', no_of_recipients: 1 } }, 2), { status: 'partial', acceptedCount: 1 });
  assert.equal(bulkOutcome({ success: false }, 2).status, 'rejected');
  assert.equal(bulkOutcome({ success: true }, 2).status, 'unknown');
  assert.equal(bulkOutcome({ success: true, data: { status: 'success', no_of_recipients: null } }, 2).status, 'unknown');
  assert.equal(bulkOutcome({ success: true, data: { status: 'success', no_of_recipients: 10 } }, 2).status, 'unknown');
});

test('campaign sending is admin-only, uses the reviewed snapshot and cannot submit twice', async t => {
  const express = require('express'), jwt = require('jsonwebtoken'), crypto = require('crypto');
  const axios = require('axios');
  const Setting = require('../models/IntegrationSetting'), Campaign = require('../models/SmsCampaign');
  const previous = process.env.INTEGRATION_ENCRYPTION_KEY;
  process.env.INTEGRATION_ENCRYPTION_KEY = 'sms-broadcast-tests-only-not-a-real-key';
  const key = crypto.createHash('sha256').update(process.env.INTEGRATION_ENCRYPTION_KEY).digest();
  const iv = crypto.randomBytes(12), cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update('test-api-key'), cipher.final()]);
  const secret = [iv, cipher.getAuthTag(), encrypted].map(part => part.toString('base64')).join('.');
  t.mock.method(Setting, 'findOne', async () => ({ userId: '123', senderId: 'TEST', secret }));
  let claimed = false, calls = 0, saved;
  const campaign = { _id: '507f1f77bcf86cd799439011', contacts: ['+94771234567', '+94717654321'], message: 'Reviewed message', recipientCount: 2 };
  t.mock.method(Campaign, 'findOneAndUpdate', async filter => {
    assert.equal(filter.status, 'draft'); assert.equal(filter.createdBy, 'admin-test');
    assert.ok(filter.expiresAt.$gt instanceof Date);
    if (claimed) return null;
    claimed = true; return campaign;
  });
  t.mock.method(Campaign, 'updateOne', async (_, update) => { saved = update.$set; });
  t.mock.method(axios, 'post', async (url, body) => {
    calls++; assert.equal(url, 'https://smslenz.lk/api/send-bulk-sms');
    assert.deepEqual(body.contacts, campaign.contacts); assert.equal(body.message, 'Reviewed message');
    return { data: { success: true, data: { status: 'success', no_of_recipients: 2, campaign_id: 43 } } };
  });
  const app = express(); app.use(express.json()); app.use('/sms', require('../routes/smsRoutes'));
  const server = app.listen(0, '127.0.0.1'); await new Promise(resolve => server.once('listening', resolve));
  const base = `http://127.0.0.1:${server.address().port}/sms`;
  const request = (path, role = 'admin', body = {}) => fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(role ? { Authorization: `Bearer ${jwt.sign({ id: 'admin-test', role }, process.env.JWT_SECRET || 'secretkey')}` } : {}) }, body: JSON.stringify(body) });
  try {
    const path = `/campaigns/${campaign._id}/send`;
    assert.equal((await request(path, null)).status, 401);
    assert.equal((await request(path, 'cashier')).status, 403);
    assert.equal((await request('/campaigns/preview', 'admin', { audience: 'selected', customerIds: [], message: 'Hi' })).status, 400);
    const responses = await Promise.all([request(path, 'admin', { contacts: ['+94770000000'], message: 'Tampered' }), request(path)]);
    assert.deepEqual(responses.map(row => row.status).sort(), [200, 409]);
    assert.equal(calls, 1); assert.equal(saved.status, 'accepted');
    claimed = false;
    t.mock.method(axios, 'post', async () => { throw new Error('timeout'); });
    const uncertain = await request(path);
    assert.equal((await uncertain.json()).status, 'unknown'); assert.equal(saved.status, 'unknown');
    assert.equal((await request(path)).status, 409);
  } finally {
    await new Promise(resolve => server.close(resolve));
    if (previous === undefined) delete process.env.INTEGRATION_ENCRYPTION_KEY; else process.env.INTEGRATION_ENCRYPTION_KEY = previous;
  }
});
