// backend/controllers/restaurantController.js
const RestaurantSetting = require("../models/RestaurantSetting");

exports.getRestaurantSetting = async (req, res) => {
  try {
    let setting = await RestaurantSetting.findOne({});
    if (!setting) {
      // Return defaults if none exists
      setting = {
        name: "Swetha Cafe & Restaurant",
        address: "337C, Galle Road, Mt. Lavinia",
        phone: "0769 886 887",
        email: "aandafoods2026@gmail.com",
        logo: "",
        accentColor: "#527c78",
        secondaryColor: "#64748b",
        tertiaryColor: "#94a3b8"
      };
    }
    res.json(setting);
  } catch (err) {
    res.status(500).json({ error: "Failed to load restaurant settings" });
  }
};

exports.updateRestaurantSetting = async (req, res) => {
  const { name, address, phone, email, logo, accentColor, secondaryColor, tertiaryColor } = req.body;
  for (const [field, color] of Object.entries({ accentColor, secondaryColor, tertiaryColor })) {
    if (color !== undefined && (typeof color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(color))) {
      return res.status(400).json({ error: `Choose a valid six-digit hex color for ${field}` });
    }
  }

  const billFields = {};
  for (const [key, max] of [['receiptHeader', 120], ['receiptFooter', 300], ['receiptTitle', 60], ['receiptTaxNumber', 80], ['receiptWebsite', 120]]) {
    if (req.body[key] !== undefined) {
      if (typeof req.body[key] !== 'string' || req.body[key].length > max) return res.status(400).json({ error: `${key} must be text of at most ${max} characters` });
      billFields[key] = req.body[key].trim();
    }
  }
  for (const key of ['receiptShowLogo', 'receiptShowEmail', 'receiptShowAddress', 'receiptShowPhone']) {
    if (req.body[key] !== undefined) {
      if (typeof req.body[key] !== 'boolean') return res.status(400).json({ error: `${key} must be a boolean` });
      billFields[key] = req.body[key];
    }
  }
  if (req.body.receiptAlignment !== undefined) {
    if (!['left', 'center'].includes(req.body.receiptAlignment)) return res.status(400).json({ error: 'Choose left or center receipt alignment' });
    billFields.receiptAlignment = req.body.receiptAlignment;
  }
  if (req.body.receiptPaperWidth !== undefined) {
    if (![58, 80].includes(Number(req.body.receiptPaperWidth))) return res.status(400).json({ error: 'Choose 58 mm or 80 mm paper' });
    billFields.receiptPaperWidth = Number(req.body.receiptPaperWidth);
  }
  if (req.body.receiptFontSize !== undefined) {
    const size = Number(req.body.receiptFontSize);
    if (!Number.isInteger(size) || size < 10 || size > 18) return res.status(400).json({ error: 'Receipt text size must be 10–18 pt' });
    billFields.receiptFontSize = size;
  }
  for (const key of ['receiptShowCustomer', 'receiptShowPayment']) {
    if (req.body[key] !== undefined) {
      if (typeof req.body[key] !== 'boolean') return res.status(400).json({ error: `${key} must be a boolean` });
      billFields[key] = req.body[key];
    }
  }
  try {
    let setting = await RestaurantSetting.findOne({});
    if (!setting) {
      setting = new RestaurantSetting({ name, address, phone, email, logo: logo || "" });
    } else {
      if (name !== undefined) setting.name = name;
      if (address !== undefined) setting.address = address;
      if (phone !== undefined) setting.phone = phone;
      if (email !== undefined) setting.email = email;
      if (logo !== undefined) setting.logo = logo;
    }

    if (accentColor !== undefined) setting.accentColor = accentColor;
    if (secondaryColor !== undefined) setting.secondaryColor = secondaryColor;
    if (tertiaryColor !== undefined) setting.tertiaryColor = tertiaryColor;
    Object.assign(setting, billFields);
    await setting.save();
    res.json(setting);
  } catch (err) {
    res.status(500).json({ error: "Failed to update restaurant settings" });
  }
};
