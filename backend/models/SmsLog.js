const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  contact: { type: String, required: true },
  message: { type: String, required: true, maxlength: 1500 },
  status: { type: String, enum: ['sent', 'failed'], required: true },
  campaignId: String,
  error: String,
  sentBy: { type: String, default: '' }
}, { timestamps: true });
schema.index({ createdAt: -1 });
module.exports = mongoose.model('SmsLog', schema);
