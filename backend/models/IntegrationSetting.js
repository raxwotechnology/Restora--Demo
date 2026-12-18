const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  name: { type: String, unique: true, required: true },
  userId: String,
  senderId: String,
  secret: String
}, { timestamps: true });

module.exports = mongoose.model('IntegrationSetting', schema);
