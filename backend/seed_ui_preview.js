/**
 * seed_ui_preview.js — fills every screen with realistic demo data so the new UI can be reviewed.
 *
 * It is ADDITIVE and does NOT touch users: it attaches data to the existing admin, cashier
 * and kitchen accounts (first active user of each role). Settings (currency, service charge,
 * restaurant details…) are only created when missing.
 *
 * Everything it creates is recorded in seed_ui_preview.manifest.json so it can be removed again.
 *
 *   node seed_ui_preview.js            -> dry run: shows target DB + what would be created
 *   node seed_ui_preview.js --yes      -> seed
 *   node seed_ui_preview.js --clean --yes -> delete ONLY what a previous run created
 *   node seed_ui_preview.js --update     -> preview today's dashboard + banking additions
 *   node seed_ui_preview.js --update --yes -> add missing preview records; safe to repeat
 *   Options: --days=30 (history length)  --uri=<mongo uri> (override MONGO_URI, e.g. a local/test DB)
 */
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const path = require("path");
const fs = require("fs");
const { buildFinancePreview } = require('./utils/previewFinanceData');
process.env.TZ = 'Asia/Colombo';

dotenv.config({ path: path.join(__dirname, ".env") });

const args = process.argv.slice(2);
const flag = (n) => args.includes(`--${n}`);
const opt = (n, d) => {
  const a = args.find((x) => x.startsWith(`--${n}=`));
  return a ? a.split("=").slice(1).join("=") : d;
};
const YES = flag("yes");
const CLEAN = flag("clean");
const UPDATE = flag("update");
const DAYS = Math.max(7, parseInt(opt("days", "30"), 10) || 30);
const MANIFEST = path.join(__dirname, "seed_ui_preview.manifest.json");

const models = {
  User: require("./models/User"),
  Menu: require("./models/Menu"),
  Employee: require("./models/Employee"),
  Supplier: require("./models/Supplier"),
  Driver: require("./models/Driver"),
  ServiceCharge: require("./models/ServiceCharge"),
  DeliveryCharge: require("./models/DeliveryCharge"),
  DeliveryChargeByPlace: require("./models/DeliveryChargeByPlace"),
  CurrencySetting: require("./models/CurrencySetting"),
  RestaurantSetting: require("./models/RestaurantSetting"),
  Order: require("./models/Order"),
  Customer: require("./models/Customer"),
  Attendance: require("./models/Attendance"),
  Salary: require("./models/Salary"),
  Expense: require("./models/Expense"),
  KitchenBill: require("./models/KitchenBill"),
  KitchenRequest: require("./models/KitchenRequest"),
  OtherExpense: require("./models/OtherExpense"),
  OtherIncome: require("./models/OtherIncome"),
  Notification: require("./models/Notification"),
  CashierShiftSummary: require("./models/CashierShiftSummary"),
  Printer: require("./models/Printer"),
  BankAccount: require('./models/BankAccount'),
  BankTransaction: require('./models/BankTransaction'),
};

// ---------- deterministic randomness (same data every run) ----------
let _s = 20260930;
const rnd = () => {
  _s |= 0; _s = (_s + 0x6d2b79f5) | 0;
  let t = Math.imul(_s ^ (_s >>> 15), 1 | _s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const int = (a, b) => Math.floor(rnd() * (b - a + 1)) + a;
const pick = (arr) => arr[int(0, arr.length - 1)];
const chance = (p) => rnd() < p;
const round = (n) => Math.round(n);

const NOW = new Date();
const dayAt = (daysAgo, h, m = 0) => {
  const d = new Date(NOW);
  d.setDate(d.getDate() - daysAgo);
  d.setHours(h, m, 0, 0);
  return d;
};
const midnight = (daysAgo) => dayAt(daysAgo, 0, 0);
const ymd = (d) => `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
const fmtTime = (h, m) => `${String(((h + 11) % 12) + 1).padStart(2, "0")}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;

// ---------- manifest ----------
const manifest = {};
const track = (name, docs) => {
  manifest[name] = (manifest[name] || []).concat(docs.map((d) => String(d._id)));
};
const saveManifest = () => {
  fs.writeFileSync(`${MANIFEST}.tmp`, JSON.stringify(manifest, null, 2));
  fs.renameSync(`${MANIFEST}.tmp`, MANIFEST);
};

async function updatePreview() {
  const [users, menus, suppliers, employees, places, currency, charge] = await Promise.all([
    models.User.find({ isActive: { $ne: false } }).select('_id role').sort({ _id: 1 }).lean(),
    models.Menu.find({ isActive: { $ne: false }, price: { $gt: 0 } }).sort({ _id: 1 }).limit(12).lean(),
    models.Supplier.find().sort({ _id: 1 }).limit(1).lean(),
    models.Employee.find().sort({ _id: 1 }).lean(),
    models.DeliveryChargeByPlace.find().sort({ _id: 1 }).lean(),
    models.CurrencySetting.findOne().lean(), models.ServiceCharge.findOne().lean(),
  ]);
  const rows = buildFinancePreview({ now: NOW, users, menus, suppliers, employees, places,
    currency: /^[A-Z]{3}$/.test(currency?.currency) ? currency.currency : 'LKR',
    servicePercent: charge?.isActive ? Number(charge.dineInCharge) || 0 : 0 });
  // Validate every planned record before making the first write.
  for (const [name, records] of Object.entries(rows)) for (const row of records) await new models[name](row).validate();
  console.log(`Today's preview (${new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(NOW)}, Asia/Colombo). Using existing active users.`);
  if (YES && fs.existsSync(MANIFEST)) Object.assign(manifest, JSON.parse(fs.readFileSync(MANIFEST, 'utf8')));
  for (const [name, records] of Object.entries(rows)) {
    const saved = await models[name].find({ _id: { $in: records.map(r => r._id) } }).select('_id createdAt updatedAt').lean();
    const existing = new Set(saved.map(r => String(r._id)));
    const missing = records.filter(r => !existing.has(r._id));
    console.log(`  ${name.padEnd(22)} ${missing.length} new, ${records.length - missing.length} already present`);
    // Repair timestamps from early preview versions without replacing edited data.
    if (models[name].schema.options.timestamps) {
      const repairs = saved.filter(r => !r.createdAt || !r.updatedAt).map(r => ({ updateOne: {
        filter: { _id: r._id }, update: { $set: { ...(!r.createdAt ? { createdAt: NOW } : {}), ...(!r.updatedAt ? { updatedAt: NOW } : {}) } },
      } }));
      if (repairs.length) {
        console.log(`    ${repairs.length} missing timestamp(s) ${YES ? 'repaired' : 'to repair'}`);
        if (YES) await models[name].collection.bulkWrite(repairs);
      }
    }
    if (!YES || !missing.length) continue;
    // Journal before each batch, so interrupted runs can be retried or cleaned.
    manifest[name] = [...new Set([...(manifest[name] || []), ...missing.map(r => r._id)])];
    saveManifest();
    await models[name].bulkWrite(missing.map(row => ({ updateOne: { filter: { _id: row._id }, update: { $setOnInsert: row }, upsert: true, timestamps: false } })), { ordered: true });
  }
  console.log(YES ? 'Preview updated. Refresh the admin dashboard, Bank Accounts and Transactions pages.' : 'DRY RUN: no data changed. Run again with --update --yes to apply.');
}

async function insert(name, Model, rows) {
  if (!rows.length) return [];
  const docs = await Model.insertMany(rows, { ordered: true });
  track(name, docs);
  console.log(`  + ${name.padEnd(22)} ${docs.length}`);
  return docs;
}

// ---------- reference data ----------
const MENU = [
  ["Classic Beef Burger", "Burgers & Sandwiches", 1200, 650, "photo-1568901346375-23c9450c58cd", 50],
  ["Crispy Chicken Burger", "Burgers & Sandwiches", 1100, 580, "photo-1625813506062-0aeb1d7a094b", 45],
  ["Club Sandwich", "Burgers & Sandwiches", 950, 470, "photo-1528735602780-2552fd46c7af", 30],
  ["Cheesy Pepperoni Pizza", "Main Course", 2400, 1200, "photo-1513104890138-7c749659a591", 20],
  ["Margherita Pizza", "Main Course", 1800, 900, "photo-1574071318508-1cdbab80d002", 25],
  ["Seafood Fried Rice", "Main Course", 1500, 780, "photo-1603133872878-685f5888c3c1", 60],
  ["Spaghetti Bolognese", "Main Course", 1650, 850, "photo-1563379091339-03b21ab4a4f8", 35],
  ["Chicken Alfredo Pasta", "Main Course", 1750, 900, "photo-1645112411341-6c4fd023714a", 30],
  ["Kottu Roti - Chicken", "Main Course", 900, 420, "photo-1697572741459-0e682f3c4bb4", 40],
  ["Grilled Chicken Plate", "Main Course", 1950, 1010, "photo-1532550907401-a500c9a57435", 3],
  ["Loaded French Fries", "Starters", 750, 320, "photo-1573080496219-bb080dd4f877", 80],
  ["Veg Spring Rolls (4 pcs)", "Starters", 650, 260, "photo-1544025162-d76694265947", 50],
  ["Chicken Wings (6 pcs)", "Starters", 1050, 540, "photo-1567620832903-9fc6debc209f", 28],
  ["Hot & Sour Chicken Soup", "Soups & Salads", 800, 380, "photo-1547592165-e1d17fed6005", 25],
  ["Classic Caesar Salad", "Soups & Salads", 1100, 480, "photo-1550304943-4f24f54ddde9", 20],
  ["Fresh Orange Juice", "Beverages", 450, 140, "photo-1621506289937-a8e4df240d0b", 100],
  ["Iced Caramel Macchiato", "Beverages", 650, 230, "photo-1517701604599-bb29b565090c", 40],
  ["Mango Smoothie", "Beverages", 550, 190, "photo-1623065422902-30a2d299bbe4", 0],
  ["Coca Cola (Can)", "Beverages", 250, 110, "photo-1622483767028-3f66f32aef97", 120],
  ["Fudge Brownie with Ice Cream", "Desserts", 750, 300, "photo-1606313564200-e75d5e30476c", 30],
  ["Strawberry Cheesecake", "Desserts", 850, 380, "photo-1524351199679-46cddf530c04", 4],
  ["Watalappan", "Desserts", 500, 190, "photo-1488477181946-6428a0291777", 22],
];

const SUPPLIERS = [
  ["Suresh Fernando", "Fresh Farms Lanka", "0112345678", "freshfarms.demo@mail.com", "No. 12, Farm Road, Nuwara Eliya"],
  ["Saman Jayawardena", "Prime Meats Lanka", "0118765432", "primemeats.demo@mail.com", "No. 45, Butcher Street, Colombo 10"],
  ["Kamal Perera", "Daily Beverages Co.", "0113334445", "beverages.demo@mail.com", "No. 88, Drink Avenue, Gampaha"],
  ["Nimal Dissanayake", "Rice & Grain Traders", "0119876543", "grains.demo@mail.com", "No. 22, Market Street, Kurunegala"],
  ["Anura Wickramasinghe", "Ocean Catch Seafood", "0114567890", "seafood.demo@mail.com", "Fisheries Harbour, Negombo"],
  ["Lakmal Gunasekara", "Dairy Delight (Pvt) Ltd", "0112223334", "dairy.demo@mail.com", "No. 7, Milk Lane, Kandy"],
];

const EMPLOYEES = [
  ["Ruwan Kumara", "Chef", 65000, 300], ["Nadeesha Silva", "Chef", 52000, 250],
  ["Dilani Perera", "Waiter", 32000, 130], ["Chaminda Silva", "Waiter", 32000, 130],
  ["Isuru Madushanka", "Waiter", 30000, 120], ["Tharanga Bandara", "Cashier", 42000, 180],
  ["Sanduni Rajapaksha", "Cashier", 40000, 170], ["Pradeep Jayasinghe", "Kitchen Helper", 28000, 110],
  ["Kavindu Fernando", "Cleaner", 25000, 100],
];

const PLACES = [
  ["Colombo 03", 250], ["Colombo 05", 300], ["Colombo 07", 300], ["Nugegoda", 350],
  ["Maharagama", 400], ["Dehiwala", 300], ["Mount Lavinia", 200], ["Moratuwa", 400],
];

const CUSTOMER_NAMES = ["Kasun Perera", "Nimali Silva", "Saman Bandara", "Ishara Fernando", "Priya Jayasinghe", "Dinesh Rathnayake",
  "Hiruni Wickrama", "Tharindu Gamage", "Chathurika Dias", "Roshan Mendis", "Amaya Karunaratne", "Lasith Weerasinghe",
  "Sachini Peiris", "Malith Senanayake", "Dulani Abeysekara", "Janaka Liyanage", "Nethmi Cooray", "Buddhika Herath",
  "Shanika Rodrigo", "Pasindu Amarasinghe", "Yasodha Samarasinghe", "Gayan Ekanayake", "Thilini Ranasinghe", "Udara Jayawardena"];

const BILL_TYPES = [["Gas", 9500, 14500], ["Electricity", 21000, 38000], ["Water", 4500, 7800], ["Cleaning", 3000, 6500], ["Repairs", 6000, 22000], ["Other", 1500, 5000]];
const OTHER_INCOME = [["Event Booking", "Birthday party hall booking"], ["Room Rental", "Private dining room rental"], ["Catering", "Office lunch catering"], ["Bottle Return", "Empty bottle returns"], ["Tips Pool", "Shared tips deposit"]];
const OTHER_EXPENSE = [["Utilities", "Internet & phone bill"], ["Supplies", "Packaging & takeaway boxes"], ["Maintenance", "AC servicing"], ["Marketing", "Social media ads"], ["Transport", "Fuel for delivery bikes"], ["Staff Welfare", "Staff tea & snacks"]];
const REQ_ITEMS = [["All-Purpose Flour", 25, "kg"], ["Chicken Breast", 15, "kg"], ["Mozzarella Cheese", 10, "kg"], ["Cooking Oil", 20, "liters"], ["Tomato Sauce", 12, "packs"],
  ["Burger Buns", 80, "pcs"], ["Fresh Cream", 8, "liters"], ["Basmati Rice", 30, "kg"], ["Take-away Boxes", 200, "pcs"], ["Spice Mix", 5, "packs"]];

// =================================================================
async function clean() {
  if (!fs.existsSync(MANIFEST)) { console.log("No manifest found — nothing to clean."); return; }
  const m = JSON.parse(fs.readFileSync(MANIFEST, "utf8"));
  const entries = Object.entries(m).sort(([a], [b]) => (a === 'BankTransaction' ? -1 : b === 'BankTransaction' ? 1 : 0));
  for (const [name, ids] of entries) {
    const res = await models[name].deleteMany({ _id: { $in: ids } });
    console.log(`  - ${name.padEnd(22)} ${res.deletedCount}`);
  }
  fs.unlinkSync(MANIFEST);
  console.log("Cleaned.");
}

async function seed() {
    if (fs.existsSync(MANIFEST)) {
    console.log("A previous seed is still in place (manifest exists). Run with --clean --yes first.");
    return;
  }
  const { User, Menu, Employee, Supplier, Driver, DeliveryChargeByPlace, Customer } = models;

  // ---- existing users (never modified) ----
  const admin = await User.findOne({ role: "admin", isActive: true }).sort({ _id: 1 });
  const cashier = await User.findOne({ role: "cashier", isActive: true }).sort({ _id: 1 });
  const kitchen = await User.findOne({ role: "kitchen", isActive: true }).sort({ _id: 1 });
  if (!admin || !cashier || !kitchen) {
    console.log(`Need one active user of each role. Found admin:${!!admin} cashier:${!!cashier} kitchen:${!!kitchen}. Aborting.`);
    return;
  }
  console.log(`Using users → admin: ${admin.email} | cashier: ${cashier.email} | kitchen: ${kitchen.email}\n`);

  // ---- settings: only when missing ----
  console.log("Settings (only created if missing):");
  if (!(await models.CurrencySetting.findOne())) track("CurrencySetting", [await models.CurrencySetting.create({ currency: "LKR", symbol: "Rs." })]);
  let sc = await models.ServiceCharge.findOne();
  if (!sc) { sc = await models.ServiceCharge.create({ dineInCharge: 10, isActive: true }); track("ServiceCharge", [sc]); }
  if (!(await models.DeliveryCharge.findOne())) track("DeliveryCharge", [await models.DeliveryCharge.create({ amount: 300, isActive: true })]);
  if (!(await models.RestaurantSetting.findOne())) track("RestaurantSetting", [await models.RestaurantSetting.create({ name: "Swetha Cafe & Restaurant", address: "337C, Galle Road, Mt. Lavinia", phone: "0769 886 887", email: "info@swethacafe.lk" })]);
  const SERVICE_PCT = Number(sc.dineInCharge) || 10;

  console.log("Data:");
  // ---- delivery places ----
  const existingPlaces = new Set((await DeliveryChargeByPlace.find({}, "placeName")).map((p) => p.placeName));
  const places = await insert("DeliveryChargeByPlace", DeliveryChargeByPlace, PLACES.filter(([n]) => !existingPlaces.has(n)).map(([placeName, charge]) => ({ placeName, charge })));
  const allPlaces = await DeliveryChargeByPlace.find({ placeName: { $in: PLACES.map((p) => p[0]) } });

  // ---- menu ----
  const menus = await insert("Menu", Menu, MENU.map(([name, category, price, cost, img, qty]) => ({
    name, category, price, cost, netProfit: price - cost,
    description: `${name} — freshly prepared to order.`,
    imageUrl: `https://images.unsplash.com/${img}?auto=format&fit=crop&w=600&q=80`,
    minimumQty: 10, currentQty: qty,
    menuStatus: qty === 0 ? "Out of Stock" : qty <= 10 ? "Low Stock" : "In Stock",
    isActive: true,
  })));
  const sellable = menus.filter((m) => m.currentQty > 0);

  // ---- suppliers ----
  const exSup = new Set((await Supplier.find({}, "email")).map((s) => s.email));
  const suppliers = await insert("Supplier", Supplier, SUPPLIERS.filter((s) => !exSup.has(s[3])).map(([name, companyName, contact, email, address]) => ({ name, companyName, contact, email, address })));
  const supList = suppliers.length ? suppliers : await Supplier.find().limit(6);

  // ---- employees ----
  const stamp = String(NOW.getFullYear()).slice(2) + String(NOW.getMonth() + 1).padStart(2, "0");
  const employees = await insert("Employee", Employee, EMPLOYEES.map(([name, role, basicSalary, otHourRate], i) => ({
    id: `EMP-D${stamp}${String(i + 1).padStart(2, "0")}`,
    name, role, basicSalary, otHourRate, workingHours: 8,
    nic: `${90 + (i % 9)}${String(5000000 + i * 137 + int(1, 99)).padStart(7, "0")}V`,
    phone: `07${int(10000000, 79999999)}`,
    address: `No. ${int(1, 99)}, ${pick(["Galle Road", "Station Road", "Temple Road", "High Level Road"])}, ${pick(["Dehiwala", "Nugegoda", "Moratuwa", "Colombo 06"])}`,
    bankAccountNo: String(int(100000000, 999999999)),
  })));
  const waiters = employees.filter((e) => e.role === "Waiter");

  // ---- drivers ----
  const drivers = await insert("Driver", Driver, [
    ["Ravi Kumara", "Motorbike", "WP-BGG-1234"], ["Nimal Perera", "Motorbike", "WP-BJJ-5678"], ["Asela Fonseka", "Three-wheeler", "WP-ABC-4421"],
  ].map(([name, vehicle, numberPlate], i) => ({
    name, vehicle, numberPlate, nic: `${88 + i}${int(1000000, 9999999)}V`, phone: `07${int(10000000, 79999999)}`,
    address: `No. ${int(1, 80)}, ${pick(["Temple Road", "Station Road", "Lake Road"])}, ${pick(["Dehiwala", "Mount Lavinia", "Ratmalana"])}`, addedBy: cashier._id,
  })));

  // ---- customers + orders ----
  const customers = CUSTOMER_NAMES.map((name, i) => ({ name, phone: `07${1 + (i % 8)}${String(1000000 + i * 40213).slice(0, 7)}` }));

  const orders = [];
  const perDay = {};
  const mkOrder = (daysAgo, hour, minute, forcedStatus) => {
    const when = dayAt(daysAgo, hour, minute);
    if (when > NOW) return;
    const key = ymd(when);
    perDay[key] = (perDay[key] || 0) + 1;
    const seq = perDay[key];

    const kind = pick(["dine", "dine", "dine", "takeaway", "takeaway", "delivery"]);
    const lines = [];
    const used = new Set();
    for (let i = 0, n = int(1, 4); i < n; i++) {
      const m = pick(sellable);
      if (used.has(String(m._id))) continue;
      used.add(String(m._id));
      lines.push({ menuId: m._id, name: m.name, price: m.price, netProfit: m.price - m.cost, quantity: int(1, 3), imageUrl: m.imageUrl });
    }
    const subtotal = lines.reduce((s, l) => s + l.price * l.quantity, 0);
    const serviceCharge = kind === "dine" ? round(subtotal * SERVICE_PCT / 100) : 0;
    const place = kind === "delivery" ? pick(allPlaces) : null;
    const deliveryCharge = place ? place.charge : 0;
    const totalPrice = subtotal + serviceCharge + deliveryCharge;

    const mix = pick(["cash", "cash", "card", "bank", "split"]);
    let cash = 0, card = 0, bank = 0;
    if (mix === "cash") cash = Math.ceil(totalPrice / 500) * 500;
    else if (mix === "card") card = totalPrice;
    else if (mix === "bank") bank = totalPrice;
    else { card = Math.floor(totalPrice / 2); cash = Math.ceil((totalPrice - card) / 100) * 100; }
    const totalPaid = cash + card + bank;

    const cust = chance(0.8) ? pick(customers) : { name: "Walk-in", phone: `0700${String(100000 + int(0, 899999))}` };
    const status = forcedStatus || "Ready";
    const waiter = kind === "dine" && waiters.length ? pick(waiters) : null;

    let deliveryStatus = null;
    if (kind === "takeaway") deliveryStatus = status === "Ready" ? "Customer Picked Up" : "Customer Pending";
    if (kind === "delivery") deliveryStatus = status === "Ready" ? "Order Delivered" : "Driver Pending";

    orders.push({
      invoiceNo: `DEMO-${key}-${String(seq).padStart(2, "0")}`,
      dailyOrderNo: seq,
      customerName: cust.name, customerPhone: cust.phone,
      tableNo: kind === "dine" ? String(int(1, 10)) : "Takeaway",
      items: lines, subtotal, serviceCharge,
      deliveryType: kind === "delivery" ? "Delivery Service" : kind === "takeaway" ? "Customer Pickup" : null,
      deliveryPlaceName: place ? place.placeName : null,
      deliveryCharge,
      deliveryNote: kind === "delivery" ? "Call on arrival" : undefined,
      deliveryStatus,
      driverId: kind === "delivery" && drivers.length ? pick(drivers)._id : null,
      totalPrice,
      payment: { cash, card, cardLast4: card ? String(int(1000, 9999)) : "", bankTransfer: bank, totalPaid, changeDue: Math.max(0, totalPaid - totalPrice), notes: "" },
      cashierId: cashier._id,
      waiterId: waiter ? waiter._id : null, waiterName: waiter ? waiter.name : null,
      status, statusUpdatedAt: new Date(when.getTime() + int(8, 25) * 60000), createdAt: when, updatedAt: when,
    });
  };

  // history: busier on weekends, 4–9 orders/day
  for (let d = DAYS; d >= 1; d--) {
    const dow = midnight(d).getDay();
    const count = int(4, 7) + (dow === 5 || dow === 6 ? int(2, 4) : 0);
    for (let i = 0; i < count; i++) mkOrder(d, int(10, 21), int(0, 59));
  }
  // today: finished ones earlier, plus a live kitchen queue
  for (let i = 0; i < 4; i++) mkOrder(0, int(9, Math.max(9, NOW.getHours() - 1)), int(0, 59));
  const live = [[8, "Pending"], [14, "Processing"], [22, "Pending"], [37, "Processing"], [48, "Pending"]]; // minutes ago (>30 = overdue)
  for (const [minsAgo, st] of live) {
    const t = new Date(NOW.getTime() - minsAgo * 60000);
    const before = orders.length;
    mkOrder(0, t.getHours(), t.getMinutes(), st);
    if (orders.length > before) orders[orders.length - 1].createdAt = t;
  }

  const insertedOrders = await insert("Order", models.Order, orders);

  // customers (phone unique) — only those not already in DB
  const phones = [...new Set(orders.filter((o) => o.customerName !== "Walk-in").map((o) => o.customerPhone))];
  const exCust = new Set((await Customer.find({ phone: { $in: phones } }, "phone")).map((c) => c.phone));
  const seenPhone = new Set();
  const custRows = [];
  for (const o of orders) {
    if (o.customerName === "Walk-in" || exCust.has(o.customerPhone) || seenPhone.has(o.customerPhone)) continue;
    seenPhone.add(o.customerPhone);
    custRows.push({ name: o.customerName, phone: o.customerPhone, createdAt: o.createdAt, updatedAt: o.createdAt });
  }
  await insert("Customer", Customer, custRows);

  // ---- attendance ----
  const att = [];
  for (let d = DAYS; d >= 0; d--) {
    const day = midnight(d);
    for (const e of employees) {
      if (day.getDay() === 0 && chance(0.6)) continue;   // mostly off on Sunday
      if (chance(0.07)) continue;                          // occasional absence
      const inH = 8 + (chance(0.25) ? 1 : 0), inM = int(0, 40);
      const punches = [{ time: fmtTime(inH, inM), type: "In" }];
      const nowMs = NOW.getTime();
      if (d === 0 && nowMs < dayAt(0, 17).getTime()) {
        if (NOW.getHours() < inH) continue;
      } else {
        punches.push({ time: fmtTime(13, int(0, 20)), type: "Break In" }, { time: fmtTime(14, int(0, 20)), type: "Break Out" });
        punches.push({ time: fmtTime(17 + (chance(0.3) ? 1 : 0), int(0, 45)), type: "Out" });
      }
      att.push({ employeeId: e._id, date: dayAt(d, inH, inM), punches });
    }
  }
  await insert("Attendance", models.Attendance, att);

  // ---- salaries (last 3 months) ----
  const sal = [];
  for (let mo = 3; mo >= 1; mo--) {
    const dt = new Date(NOW.getFullYear(), NOW.getMonth() - mo + 1, 0, 17, 0, 0); // last day of that month
    for (const e of employees) {
      const otHours = int(0, 18);
      sal.push({ employee: e._id, basicSalary: e.basicSalary, otHours, otRate: e.otHourRate, total: e.basicSalary + otHours * e.otHourRate, date: dt });
    }
  }
  await insert("Salary", models.Salary, sal);

  // ---- supplier expenses with bill items ----
  const exp = [];
  const GOODS = [["Chicken (kg)", 1450], ["Beef (kg)", 2400], ["Rice 25kg bag", 9800], ["Cooking oil (L)", 720], ["Vegetables mix (kg)", 380], ["Mozzarella (kg)", 2600], ["Prawns (kg)", 3200], ["Milk (L)", 280], ["Soft drinks crate", 2800], ["Flour 10kg", 1900]];
  for (let i = 0; i < 28; i++) {
    const items = [];
    for (let k = 0, n = int(1, 4); k < n; k++) {
      const [description, unitPrice] = pick(GOODS);
      const quantity = int(2, 15);
      items.push({ description, quantity, unitPrice, total: quantity * unitPrice });
    }
    exp.push({
      supplier: pick(supList)._id, billNo: `BILL-${String(1000 + i)}`,
      amount: items.reduce((s, x) => s + x.total, 0), billItems: items,
      description: "Weekly stock purchase", paymentMethod: pick(["Cash", "Cash", "Bank Transfer", "Cheque"]),
      date: dayAt(int(1, DAYS), int(8, 11)),
    });
  }
  await insert("Expense", models.Expense, exp);

  // ---- restaurant bills / other income / other expenses ----
  const bills = [];
  for (let mo = 0; mo < 3; mo++) for (const [type, lo, hi] of BILL_TYPES) {
    if (type === "Repairs" || type === "Other" ? chance(0.5) : true)
      bills.push({ type, amount: round(int(lo, hi) / 10) * 10, date: dayAt(mo * 28 + int(1, 20), 10), description: `${type} — monthly`, paymentMethod: pick(["Cash", "Bank Transfer"]), addedBy: admin._id });
  }
  await insert("KitchenBill", models.KitchenBill, bills);

  const inc = [];
  for (let i = 0; i < 14; i++) { const [source, description] = pick(OTHER_INCOME); inc.push({ source, description, amount: int(3, 40) * 500, date: dayAt(int(0, DAYS), int(9, 20)), paymentMethod: pick(["Cash", "Bank Transfer"]), addedBy: pick([admin, cashier])._id }); }
  await insert("OtherIncome", models.OtherIncome, inc);

  const oexp = [];
  for (let i = 0; i < 16; i++) { const [category, description] = pick(OTHER_EXPENSE); oexp.push({ category, description, amount: int(2, 45) * 250, date: dayAt(int(0, DAYS), int(9, 20)), paymentMethod: pick(["Cash", "Bank Transfer"]), addedBy: pick([admin, cashier])._id }); }
  await insert("OtherExpense", models.OtherExpense, oexp);

  // ---- kitchen requests ----
  await insert("KitchenRequest", models.KitchenRequest, REQ_ITEMS.map(([item, quantity, unit], i) => ({
    requestedBy: kitchen._id, item, quantity, unit, reason: pick(["Stock running low", "Weekend rush preparation", "Weekly top-up", "New menu item trial"]),
    status: i < 3 ? "Pending" : pick(["Approved", "Approved", "Rejected"]), date: dayAt(i + 1, int(8, 16)),
  })));

  // ---- cashier shift summaries (one per day for the cashier) ----
  const shifts = [];
  for (let d = Math.min(DAYS, 21); d >= 1; d--) {
    const day = midnight(d);
    const key = ymd(dayAt(d, 12));
    const cashOrders = orders.filter((o) => ymd(o.createdAt) === key).reduce((s, o) => s + (o.payment.cash - o.payment.changeDue), 0);
    const startingCash = 10000;
    const cashIns = chance(0.4) ? [{ description: "Float top-up", amount: 2000, timestamp: dayAt(d, 14) }] : [];
    const cashOuts = chance(0.5) ? [{ description: "Gas cylinder", amount: int(2, 6) * 500, timestamp: dayAt(d, 16) }] : [];
    const expected = startingCash + Math.max(0, cashOrders) + cashIns.reduce((s, x) => s + x.amount, 0) - cashOuts.reduce((s, x) => s + x.amount, 0);
    const actual = expected + (chance(0.7) ? 0 : int(-4, 3) * 50);
    shifts.push({ cashierId: cashier._id, date: day, startingCash, cashIns, cashOuts, totalCashFromOrders: Math.max(0, cashOrders), expectedClosingCash: expected, actualClosingCash: actual, discrepancy: actual - expected, submittedAt: dayAt(d, 22), isSubmitted: true });
  }
  await insert("CashierShiftSummary", models.CashierShiftSummary, shifts.filter((s) => !Number.isNaN(s.expectedClosingCash)));

  // ---- printers ----
  await insert("Printer", models.Printer, [
    { name: "Kitchen Printer (Epson TM-T82)", ipAddress: "192.168.1.50", port: 9100, type: "wifi_network", role: "kitchen" },
    { name: "Counter Receipt Printer", ipAddress: "", port: 9100, type: "qz_tray", role: "cashier" },
  ]);

  // ---- notifications (auto-expire after 7 days by TTL) ----
  const mins = (n) => new Date(NOW.getTime() - n * 60000);
  await insert("Notification", models.Notification, [
    { userId: kitchen._id, role: "kitchen", message: "New order #" + (perDay[ymd(NOW)] || 1) + " received — Table 4", isRead: false, createdAt: mins(6) },
    { userId: kitchen._id, role: "kitchen", message: "Order is overdue (30+ min) — please check the queue", isRead: false, createdAt: mins(15) },
    { userId: cashier._id, role: "cashier", message: "Order #3 is ready for pickup.", isRead: false, createdAt: mins(22) },
    { userId: cashier._id, role: "cashier", message: "Low stock: Grilled Chicken Plate (3 left)", isRead: false, createdAt: mins(95) },
    { userId: admin._id, role: "admin", message: "Kitchen requested 'All-Purpose Flour' (25 kg)", isRead: false, createdAt: mins(40) },
    { userId: admin._id, role: "admin", message: "Low stock: Strawberry Cheesecake (4 left)", isRead: false, createdAt: mins(180) },
    { userId: admin._id, role: "admin", message: "Daily sales report is ready", isRead: true, createdAt: mins(600) },
  ]);

  saveManifest();
  console.log(`\nDone. Manifest written to ${path.basename(MANIFEST)} (use --clean --yes to remove everything this script created).`);
  console.log(`Orders: ${orders.length} over ${DAYS} days incl. ${live.length} live kitchen orders today.`);
}

// =================================================================
(async () => {
  try {
    if (UPDATE && CLEAN) throw new Error('Use --update or --clean, not both.');
    const uri = opt("uri", process.env.MONGO_URI);
    if (!uri) throw new Error("MONGO_URI not set");
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
    const { host, name } = mongoose.connection;
    console.log(`Target database → host: ${host}  db: ${name}\n`);

    if (UPDATE) { await updatePreview(); return; }

    if (!YES) {
      console.log(CLEAN
        ? "DRY RUN: would delete only the documents listed in the manifest."
        : `DRY RUN: would ADD demo data (${DAYS} days of orders, attendance, salaries, expenses, menu, staff, suppliers…) to the database above.\nExisting users are not changed.`);
      console.log("\nRe-run with --yes to proceed. Tip: point --uri at a local/test database if the target above is live data.");
      return;
    }
    if (CLEAN) await clean(); else await seed();
  } catch (e) {
    console.error("Seed failed:", e.message);
    if (Object.keys(manifest).length) { saveManifest(); console.error("Partial data was written; manifest saved so you can run --clean --yes."); }
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
})();
