const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  address: { type: String, trim: true, maxlength: 200, default: '' },
  phone: { type: String, trim: true, maxlength: 30, default: '' },
  isMain: { type: Boolean, default: false },
  active: { type: Boolean, default: true }
}, { timestamps: true });
module.exports = mongoose.model('Branch', schema);
