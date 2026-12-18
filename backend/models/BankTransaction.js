const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  account: { type: mongoose.Schema.Types.ObjectId, ref: 'BankAccount', required: true, index: true },
  type: { type: String, enum: ['credit', 'debit'], required: true },
  amount: { type: Number, required: true, min: 0.01 },
  description: { type: String, required: true, trim: true, maxlength: 240 },
  reference: { type: String, trim: true, default: '', maxlength: 120 },
  category: { type: String, trim: true, default: '', maxlength: 80 },
  date: { type: String, required: true },
  status: { type: String, enum: ['completed', 'pending', 'reversed'], default: 'completed', required: true },
  notes: { type: String, trim: true, default: '', maxlength: 1000 },
  recordedBy: { type: String, required: true },
}, { timestamps: true });
schema.index({ date: -1, createdAt: -1 });
module.exports = mongoose.model('BankTransaction', schema);
