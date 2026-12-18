const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  bankName: { type: String, required: true, trim: true, maxlength: 120 },
  accountName: { type: String, required: true, trim: true, maxlength: 120 },
  accountNumber: { type: String, required: true, trim: true, maxlength: 60 },
  branch: { type: String, trim: true, default: '', maxlength: 120 },
  accountType: { type: String, enum: ['current', 'savings'], default: 'current' },
  currency: { type: String, required: true, match: /^[A-Z]{3}$/ },
  openingBalance: { type: Number, default: 0 },
}, { timestamps: true });
schema.index({ bankName: 1, accountNumber: 1 }, { unique: true });
module.exports = mongoose.model('BankAccount', schema);
