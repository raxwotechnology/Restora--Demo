const express = require('express');
const mongoose = require('mongoose');
const Branch = require('../models/Branch');
const Order = require('../models/Order');
const auth = require('../middleware/authMiddleware');
const router = express.Router();
router.use(auth(['admin', 'cashier', 'kitchen']));

async function ensureMain() {
  const existing = await Branch.findOne({ isMain: true });
  if (existing) return existing;
  return Branch.findOneAndUpdate({ name: 'Main Branch' }, { $setOnInsert: { name: 'Main Branch', isMain: true, active: true } }, { upsert: true, new: true });
}
router.get('/', async (req, res) => {
  try { await ensureMain(); res.json(await Branch.find({}).sort({ isMain: -1, name: 1 }).lean()); }
  catch { res.status(500).json({ error: 'Could not load branches' }); }
});
router.post('/', auth(['admin']), async (req, res) => {
  const name = String(req.body.name || '').trim();
  if (!name || name.length > 100) return res.status(400).json({ error: 'Enter a branch name up to 100 characters.' });
  try { await ensureMain(); res.status(201).json(await Branch.create({ name, address: String(req.body.address || '').trim(), phone: String(req.body.phone || '').trim() })); }
  catch { res.status(500).json({ error: 'Could not create branch' }); }
});
router.patch('/:id', auth(['admin']), async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ error: 'Invalid branch' });
  const fields = {};
  for (const key of ['name', 'address', 'phone']) if (req.body[key] !== undefined) fields[key] = String(req.body[key]).trim();
  if (req.body.active !== undefined) fields.active = Boolean(req.body.active);
  if (!fields.name && req.body.name !== undefined) return res.status(400).json({ error: 'Branch name is required' });
  try {
    const branch = await Branch.findById(req.params.id);
    if (!branch) return res.status(404).json({ error: 'Branch not found' });
    if (branch.isMain && fields.active === false) return res.status(400).json({ error: 'The main branch must remain active.' });
    Object.assign(branch, fields); await branch.save(); res.json(branch);
  } catch { res.status(400).json({ error: 'Could not update branch' }); }
});
router.get('/summary', async (req, res) => {
  try {
    const main = await ensureMain();
    const branches = await Branch.find({}).sort({ isMain: -1, name: 1 }).lean();
    const from = req.query.from ? new Date(`${req.query.from}T00:00:00+05:30`) : new Date(Date.now() - 30 * 86400000);
    const to = req.query.to ? new Date(`${req.query.to}T23:59:59.999+05:30`) : new Date();
    if (!Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime()) || from > to) return res.status(400).json({ error: 'Invalid date range' });
    const totals = await Order.aggregate([{ $match: { createdAt: { $gte: from, $lte: to } } }, { $group: { _id: '$branchId', orders: { $sum: 1 }, revenue: { $sum: '$totalPrice' } } }]);
    const byId = new Map();
    totals.forEach(row => { const id = String(row._id || main._id); const old = byId.get(id) || { orders: 0, revenue: 0 }; byId.set(id, { orders: old.orders + row.orders, revenue: old.revenue + row.revenue }); });
    res.json(branches.map(branch => ({ ...branch, orders: byId.get(String(branch._id))?.orders || 0, revenue: byId.get(String(branch._id))?.revenue || 0 })));
  } catch { res.status(500).json({ error: 'Could not load branch summary' }); }
});
module.exports = router;
