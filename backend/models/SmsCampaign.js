const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  message: { type: String, required: true, maxlength: 1500 },
  audience: { type: String, enum: ['all', 'selected'], required: true },
  contacts: { type: [String], required: true },
  recipientCount: { type: Number, required: true },
  invalidCount: { type: Number, default: 0 },
  duplicateCount: { type: Number, default: 0 },
  status: { type: String, enum: ['draft', 'sending', 'accepted', 'partial', 'rejected', 'unknown'], default: 'draft' },
  acceptedCount: Number,
  providerCampaignId: String,
  senderId: String,
  error: String,
  createdBy: { type: String, required: true },
  expiresAt: Date,
  submittedAt: Date
}, { timestamps: true });
schema.index({ createdAt: -1 });
module.exports = mongoose.model('SmsCampaign', schema);
