// backend/models/RestaurantSetting.js
const mongoose = require("mongoose");

const restaurantSettingSchema = new mongoose.Schema({
  receiptTitle: { type: String, default: '', maxlength: 60 },
  receiptTaxNumber: { type: String, default: '', maxlength: 80 },
  receiptWebsite: { type: String, default: '', maxlength: 120 },
  receiptAlignment: { type: String, enum: ['center', 'left'], default: 'center' },
  receiptPaperWidth: { type: Number, enum: [58, 80], default: 80 },
  receiptFontSize: { type: Number, min: 10, max: 18, default: 12 },
  receiptShowCustomer: { type: Boolean, default: true },
  receiptShowPayment: { type: Boolean, default: true },
  receiptShowAddress: { type: Boolean, default: true },
  receiptShowPhone: { type: Boolean, default: true },
  receiptHeader: { type: String, default: '', maxlength: 120 },
  receiptFooter: { type: String, default: 'Thank you for your order!', maxlength: 300 },
  receiptShowLogo: { type: Boolean, default: true },
  receiptShowEmail: { type: Boolean, default: true },
  name: {
    type: String,
    default: "Swetha Cafe & Restaurant"
  },
  address: {
    type: String,
    default: "337C, Galle Road, Mt. Lavinia"
  },
  phone: {
    type: String,
    default: "0769 886 887"
  },
  email: {
    type: String,
    default: "aandafoods2026@gmail.com"
  },
  accentColor: {
    type: String,
    default: "#527c78",
    match: /^#[0-9a-fA-F]{6}$/
  },
  logo: {
    type: String,
    default: "" // Base64 data URL
  },
  secondaryColor: { type: String, default: "#64748b", match: /^#[0-9a-fA-F]{6}$/ },
  tertiaryColor: { type: String, default: "#94a3b8", match: /^#[0-9a-fA-F]{6}$/ }
});

module.exports = mongoose.model("RestaurantSetting", restaurantSettingSchema);
