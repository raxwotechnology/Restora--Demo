const router = require('express').Router();
const mongoose = require('mongoose');
const BankAccount = require('../models/BankAccount');
const BankTransaction = require('../models/BankTransaction');
const auth = require('../middleware/authMiddleware');
const { money, dateOnly } = require('../utils/bankingValidation');

router.use(auth(['admin']));
const handler = (fn) => async (req, res) => {
  try { await fn(req, res); }
  catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: 'This bank account already exists.' });
    if (['ValidationError', 'CastError'].includes(error.name) || error.status === 400) return res.status(400).json({ error: error.message });
    console.error('Banking request failed:', error.message);
    res.status(500).json({ error: 'Unable to save or load banking data. Please try again.' });
  }
};
function validate(fn) { try { return fn(); } catch (e) { e.status = 400; throw e; } }
function validId(id) { if (!mongoose.isObjectIdOrHexString(id)) { const e = new Error('Invalid record ID.'); e.status = 400; throw e; } }
const accountFields = (body) => Object.fromEntries(['bankName', 'accountName', 'accountNumber', 'branch', 'accountType'].map(key => [key, body[key]]));

router.get('/accounts', handler(async (req, res) => {
  const [accounts, movements] = await Promise.all([
    BankAccount.find().sort({ bankName: 1 }).lean(),
    BankTransaction.aggregate([
      { $match: { status: 'completed' } },
      { $group: { _id: '$account', credits: { $sum: { $cond: [{ $eq: ['$type', 'credit'] }, { $round: [{ $multiply: ['$amount', 100] }, 0] }, 0] } }, debits: { $sum: { $cond: [{ $eq: ['$type', 'debit'] }, { $round: [{ $multiply: ['$amount', 100] }, 0] }, 0] } } } }
    ])
  ]);
  const totals = new Map(movements.map(m => [String(m._id), m]));
  res.json(accounts.map(account => {
    const { credits = 0, debits = 0 } = totals.get(String(account._id)) || {};
    return { ...account, credits: credits / 100, debits: debits / 100, balance: (Math.round(account.openingBalance * 100) + credits - debits) / 100 };
  }));
}));
router.post('/accounts', handler(async (req, res) => {
  const openingBalance = validate(() => money(req.body.openingBalance ?? 0));
  const account = await BankAccount.create({ ...accountFields(req.body), openingBalance, currency: String(req.body.currency || 'LKR').toUpperCase() });
  res.status(201).json(account);
}));
router.put('/accounts/:id', handler(async (req, res) => {
  validId(req.params.id);
  const account = await BankAccount.findByIdAndUpdate(req.params.id, { $set: accountFields(req.body) }, { new: true, runValidators: true });
  if (!account) return res.status(404).json({ error: 'Bank account not found.' });
  res.json(account);
}));
router.get('/transactions', handler(async (req, res) => {
  res.json(await BankTransaction.find().populate('account', 'bankName accountNumber currency').sort({ date: -1, createdAt: -1 }).lean());
}));
const transactionFields = async (req) => {
  const body = req.body;
  validId(body.account);
  if (!await BankAccount.exists({ _id: body.account })) { const e = new Error('Select an existing bank account.'); e.status = 400; throw e; }
  return {
    account: body.account, type: body.type, amount: validate(() => money(body.amount, true)),
    date: validate(() => dateOnly(body.date)), description: body.description,
    category: body.category, reference: body.reference, status: body.status, notes: body.notes,
  };
};
router.post('/transactions', handler(async (req, res) => {
  res.status(201).json(await BankTransaction.create({ ...await transactionFields(req), recordedBy: String(req.user.id || req.user._id || req.user.email || 'admin') }));
}));
router.put('/transactions/:id', handler(async (req, res) => {
  validId(req.params.id);
  const transaction = await BankTransaction.findByIdAndUpdate(req.params.id, { $set: await transactionFields(req) }, { new: true, runValidators: true });
  if (!transaction) return res.status(404).json({ error: 'Transaction not found.' });
  res.json(transaction);
}));
module.exports = router;
