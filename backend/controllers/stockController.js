const mongoose = require('mongoose');
const Menu = require('../models/Menu');
exports.list = async (req, res) => {
  try { res.json(await Menu.find({}).select('-imageUrl').sort({ name: 1 }).lean()); }
  catch { res.status(500).json({ error: 'Could not load stock.' }); }
};
exports.adjust = async (req, res) => {
  const { delta, minimumQty, expectedQty, reason } = req.body;
  if (!mongoose.isValidObjectId(req.params.id) || !Number.isSafeInteger(delta) || !Number.isSafeInteger(expectedQty) || !Number.isSafeInteger(minimumQty) || minimumQty < 0 || typeof reason !== 'string' || !reason.trim() || reason.length > 240 || !Number.isSafeInteger(expectedQty + delta) || expectedQty + delta < 0) return res.status(400).json({ error: 'Enter whole quantities, a nonnegative threshold and a reason. Stock cannot fall below zero.' });
  try {
    const currentQty = expectedQty + delta;
    const item = await Menu.findOneAndUpdate({ _id: req.params.id, currentQty: expectedQty }, {
      $set: { currentQty, minimumQty, menuStatus: currentQty === 0 ? 'Out of Stock' : currentQty <= minimumQty ? 'Low Stock' : 'In Stock' },
      $push: { stockHistory: { $each: [{ at: new Date(), delta, reason: reason.trim(), actor: String(req.user.id || req.user._id || 'admin') }], $slice: -100 } }
    }, { new: true, runValidators: true }).select('-imageUrl');
    if (!item) return res.status(409).json({ error: 'Stock changed or the item was removed. Refresh and try again.' });
    res.json(item);
  } catch { res.status(500).json({ error: 'Could not update stock.' }); }
};
