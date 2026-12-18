const express = require('express');
const crypto = require('crypto');
const axios = require('axios');
const auth = require('../middleware/authMiddleware');
const IntegrationSetting = require('../models/IntegrationSetting');
const SmsLog = require('../models/SmsLog');
const Customer = require('../models/Customer');
const SmsCampaign = require('../models/SmsCampaign');
const mongoose = require('mongoose');
const { buildSmsAudience, normalizeSmsPhone, bulkOutcome } = require('../utils/smsAudience');
const router = express.Router();
router.use(auth(['admin', 'cashier']));

function cipherKey() {
  const source = process.env.INTEGRATION_ENCRYPTION_KEY;
  if (!source || source.length < 32) throw new Error('Set INTEGRATION_ENCRYPTION_KEY to at least 32 characters on the server.');
  return crypto.createHash('sha256').update(source).digest();
}
function encrypt(value) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', cipherKey(), iv);
  const encrypted = Buffer.concat([cipher.update(value, 'utf8'), cipher.final()]);
  return [iv, cipher.getAuthTag(), encrypted].map(part => part.toString('base64')).join('.');
}
function decrypt(value) {
  const [iv, tag, data] = value.split('.').map(part => Buffer.from(part, 'base64'));
  const decipher = crypto.createDecipheriv('aes-256-gcm', cipherKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8');
}
function publicConfig(item) { return { userId: item?.userId || '', senderId: item?.senderId || '', configured: Boolean(item?.secret) }; }
router.get('/settings', auth(['admin']), async (req, res) => {
  try { res.json(publicConfig(await IntegrationSetting.findOne({ name: 'smslenz' }))); }
  catch { res.status(500).json({ error: 'Could not load SMS settings' }); }
});
router.put('/settings', auth(['admin']), async (req, res) => {
  const userId = String(req.body.userId || '').trim();
  const senderId = String(req.body.senderId || '').trim();
  const apiKey = String(req.body.apiKey || '').trim();
  if (!/^\d{1,20}$/.test(userId) || !/^[\w -]{2,30}$/.test(senderId) || apiKey.length > 250) return res.status(400).json({ error: 'Enter a valid SMSLenz user ID, sender ID and API key.' });
  try {
    let item = await IntegrationSetting.findOne({ name: 'smslenz' });
    if (!item && !apiKey) return res.status(400).json({ error: 'Enter an API key.' });
    if (!item) item = new IntegrationSetting({ name: 'smslenz' });
    item.userId = userId; item.senderId = senderId;
    if (apiKey) item.secret = encrypt(apiKey);
    await item.save(); res.json(publicConfig(item));
  } catch (error) { res.status(503).json({ error: error.message }); }
});
router.post('/send', async (req, res) => {
  const contact = String(req.body.contact || '').trim();
  const message = String(req.body.message || '').trim();
  if (!/^\+[1-9]\d{7,14}$/.test(contact) || !message || message.length > 1500) return res.status(400).json({ error: 'Use an international phone number (for example +9476...) and a message up to 1500 characters.' });
  try {
    const item = await IntegrationSetting.findOne({ name: 'smslenz' });
    if (!item?.secret) return res.status(400).json({ error: 'Save SMSLenz settings first.' });
    const { data } = await axios.post('https://smslenz.lk/api/send-sms', { user_id: item.userId, api_key: decrypt(item.secret), sender_id: item.senderId, contact, message }, { timeout: 15000 });
    const success = data?.success === true && data?.data?.status === 'success';
    await SmsLog.create({ contact, message, status: success ? 'sent' : 'failed', campaignId: String(data?.data?.campaign_id || ''), error: success ? '' : String(data?.message || 'SMSLenz rejected the message'), sentBy: String(req.user?.id || '') });
    if (!success) return res.status(502).json({ error: data?.message || 'SMSLenz rejected the message.' });
    res.json({ success: true, campaignId: data.data.campaign_id, creditBalance: data.data.sms_credit_balance });
  } catch (error) { res.status(502).json({ error: error.response?.data?.message || error.message || 'SMSLenz is unavailable.' }); }
});
router.get('/customers', auth(['admin']), async (req, res) => {
  try {
    const customers = await Customer.find({}).select('name phone').sort({ name: 1, _id: 1 }).lean();
    res.json(customers.map(customer => ({ ...customer, smsPhone: normalizeSmsPhone(customer.phone) })));
  } catch { res.status(500).json({ error: 'Could not load the customer audience.' }); }
});
router.post('/campaigns/preview', auth(['admin']), async (req, res) => {
  const { audience, customerIds, message } = req.body;
  if (!['all', 'selected'].includes(audience) || typeof message !== 'string' || !message.trim() || message.trim().length > 1500) return res.status(400).json({ error: 'Choose an audience and enter a message of up to 1500 characters.' });
  if (audience === 'selected' && (!Array.isArray(customerIds) || !customerIds.length || customerIds.some(id => typeof id !== 'string' || !mongoose.isValidObjectId(id)))) return res.status(400).json({ error: 'Select at least one customer.' });
  try {
    const customers = await Customer.find(audience === 'all' ? {} : { _id: { $in: customerIds } }).select('name phone').sort({ name: 1, _id: 1 }).lean();
    const result = buildSmsAudience(customers);
    if (!result.recipients.length) return res.status(400).json({ error: 'This audience has no valid Sri Lankan mobile numbers.' });
    const campaign = await SmsCampaign.create({ message: message.trim(), audience, contacts: result.recipients.map(row => row.phone), recipientCount: result.recipients.length, invalidCount: result.invalid, duplicateCount: result.duplicates, createdBy: String(req.user.id), expiresAt: new Date(Date.now() + 30 * 60000) });
    res.status(201).json({ id: campaign._id, message: campaign.message, audience, recipientCount: campaign.recipientCount, invalidCount: result.invalid, duplicateCount: result.duplicates, totalCustomers: result.totalCustomers, recipients: result.recipients.slice(0, 20), expiresAt: campaign.expiresAt });
  } catch { res.status(500).json({ error: 'Could not prepare the customer broadcast.' }); }
});
router.get('/campaigns', auth(['admin']), async (req, res) => {
  try { res.json(await SmsCampaign.find({ status: { $ne: 'draft' } }).select('-contacts').sort({ submittedAt: -1 }).limit(50).lean()); }
  catch { res.status(500).json({ error: 'Could not load campaign history.' }); }
});
router.post('/campaigns/:id/send', auth(['admin']), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid campaign.' });
  let campaign;
  try {
    const setting = await IntegrationSetting.findOne({ name: 'smslenz' });
    if (!setting?.secret) return res.status(400).json({ error: 'Save SMSLenz settings first.' });
    const apiKey = decrypt(setting.secret);
    // Only the creator can submit this exact, unexpired recipient snapshot once.
    campaign = await SmsCampaign.findOneAndUpdate({ _id: req.params.id, createdBy: String(req.user.id), status: 'draft', expiresAt: { $gt: new Date() } }, { $set: { status: 'sending', submittedAt: new Date(), senderId: setting.senderId } }, { new: true });
    if (!campaign) return res.status(409).json({ error: 'This preview has expired or was already submitted. Check campaign history before preparing another broadcast.' });
    let outcome, providerCampaignId, providerError;
    try {
      const { data } = await axios.post('https://smslenz.lk/api/send-bulk-sms', { user_id: setting.userId, api_key: apiKey, sender_id: setting.senderId, contacts: campaign.contacts, message: campaign.message }, { timeout: 30000 });
      outcome = bulkOutcome(data, campaign.recipientCount);
      providerCampaignId = data?.data?.campaign_id == null ? undefined : String(data.data.campaign_id);
      if (outcome.status !== 'accepted') providerError = String(data?.message || 'Check this campaign in SMSLenz before retrying.');
    } catch (error) {
      outcome = error.response?.data?.success === false ? { status: 'rejected', acceptedCount: 0 } : { status: 'unknown' };
      providerError = outcome.status === 'unknown' ? 'Delivery submission could not be confirmed. Check SMSLenz before sending another broadcast.' : 'SMSLenz rejected the campaign. Check your sender, credit and credentials.';
    }
    await SmsCampaign.updateOne({ _id: campaign._id }, { $set: { ...outcome, providerCampaignId, error: providerError || '' } });
    res.json({ id: campaign._id, ...outcome, recipientCount: campaign.recipientCount, providerCampaignId, error: providerError });
  } catch {
    res.status(503).json({ error: campaign ? 'Submission status is uncertain. Check campaign history and SMSLenz before sending again.' : 'Could not submit the broadcast. Check your SMS settings.' });
  }
});
router.get('/history', auth(['admin']), async (req, res) => {
  try { res.json(await SmsLog.find({}).sort({ createdAt: -1 }).limit(50).lean()); }
  catch { res.status(500).json({ error: 'Could not load SMS history' }); }
});
module.exports = router;
