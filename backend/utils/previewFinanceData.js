const { createHash } = require('node:crypto');

const previewId = key => createHash('sha256').update(`swetha-ui-finance-v1:${key}`).digest('hex').slice(0, 24);
const dateKey = date => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);

function buildFinancePreview({ now, users, menus, suppliers = [], employees = [], places = [], currency = 'LKR', servicePercent = 0 }) {
  const admin = users.find(u => u.role === 'admin');
  const cashiers = users.filter(u => u.role === 'cashier');
  if (!admin) throw new Error('An active admin user is required.');
  if (!menus.length) throw new Error('Add a menu item or run the full preview seed first.');
  if (!cashiers.length) cashiers.push(admin);
  const today = dateKey(now);
  const midnight = new Date(`${today}T00:00:00+05:30`);
  const at = index => new Date(Math.max(midnight.getTime(), now.getTime() - (index + 1) * 4 * 60000));
  const rows = {};
  const add = (model, key, values) => {
    const row = { _id: previewId(`${model}:${key}`), createdAt: now, updatedAt: now, ...values };
    (rows[model] ||= []).push(row); return row;
  };
  const bank = ['Commercial Bank', 'HNB', 'Sampath Bank'].map((name, i) => add('BankAccount', `${currency}:${i}`, {
    bankName: `Demo · ${name}`, accountName: 'Restaurant UI preview', accountNumber: `DEMO-${currency}-${10001 + i}`,
    branch: 'Colombo (sample)', accountType: i === 1 ? 'savings' : 'current', currency,
    openingBalance: [125000, 85000, 45000][i],
  }));
  const waiters = employees.filter(e => e.role === 'Waiter');
  const count = Math.max(12, cashiers.length * 3);
  for (let i = 0; i < count; i++) {
    const cashier = cashiers[i % cashiers.length];
    const menu = menus[i % menus.length];
    const quantity = 1 + i % 3;
    const subtotal = Math.round(Number(menu.price) * quantity * 100) / 100;
    const channel = Math.floor(i / cashiers.length) % 3;
    const serviceCharge = channel === 0 ? Math.round(subtotal * servicePercent) / 100 : 0;
    const place = places[i % Math.max(1, places.length)];
    const deliveryCharge = channel === 2 ? Number(place?.charge || 250) : 0;
    const totalPrice = Math.round((subtotal + serviceCharge + deliveryCharge) * 100) / 100;
    const status = i >= count - 2 ? (i % 2 ? 'Pending' : 'Processing') : 'Ready';
    const when = at(i);
    const waiter = channel === 0 && waiters.length ? waiters[i % waiters.length] : null;
    const method = ['cash', 'card', 'bankTransfer'][i % 3];
    add('Order', `${today}:${i}`, {
      invoiceNo: `DEMO-UI-${today}-${i + 1}`, dailyOrderNo: i + 1,
      customerName: 'UI Preview Customer', customerPhone: '0000000000',
      tableNo: channel === 0 ? String(1 + i % 6) : 'Takeaway',
      items: [{ menuId: menu._id, name: menu.name, price: menu.price, quantity, netProfit: Number(menu.netProfit ?? (menu.price - (menu.cost || 0))), imageUrl: menu.imageUrl }],
      subtotal, serviceCharge, deliveryCharge, totalPrice,
      deliveryType: channel === 2 ? 'Delivery Service' : channel === 1 ? 'Customer Pickup' : null,
      deliveryPlaceName: channel === 2 ? place?.placeName || 'Colombo (sample)' : null,
      deliveryStatus: channel === 2 ? (status === 'Ready' ? 'Order Delivered' : 'Driver Pending') : channel === 1 ? (status === 'Ready' ? 'Customer Picked Up' : 'Customer Pending') : null,
      payment: { cash: 0, card: 0, bankTransfer: 0, [method]: totalPrice, totalPaid: totalPrice, changeDue: 0, notes: 'Demo UI preview' },
      cashierId: cashier._id, waiterId: waiter?._id || null, waiterName: waiter?.name || null,
      status, statusUpdatedAt: new Date(Math.min(now.getTime(), when.getTime() + 120000)), createdAt: when, updatedAt: when,
    });
  }
  add('OtherIncome', today, { source: 'Demo catering booking', description: 'UI preview sample income', amount: 12500, date: at(1), paymentMethod: 'Bank Transfer', addedBy: admin._id });
  add('OtherExpense', today, { category: 'Supplies', description: 'Demo takeaway packaging', amount: 2750, date: at(2), paymentMethod: 'Cash', addedBy: admin._id });
  add('KitchenBill', today, { type: 'Gas', description: 'Demo kitchen gas refill', amount: 4500, date: at(3), paymentMethod: 'Bank Transfer', addedBy: admin._id });
  if (suppliers.length) add('Expense', today, { supplier: suppliers[0]._id, billNo: `DEMO-UI-${today}`, amount: 6500, description: 'Demo stock purchase', date: at(4), paymentMethod: 'Bank Transfer', billItems: [{ description: 'Sample kitchen supplies', quantity: 5, unitPrice: 1300, total: 6500 }] });
  if (employees.length) add('Salary', today, { employee: employees[0]._id, basicSalary: 2500, otHours: 0, otRate: 0, total: 2500, date: at(5) });
  // A month of ledger activity, including today and all supported states.
  for (let day = 29; day >= 0; day--) {
    const date = dateKey(new Date(midnight.getTime() - day * 86400000));
    for (let i = 0; i < 3; i++) {
      add('BankTransaction', `${date}:${i}:${currency}`, {
        account: bank[i]._id, type: i === 1 ? 'debit' : 'credit', amount: 2500 + (day % 7) * 750 + i * 1200,
        description: ['Demo sales deposit', 'Demo supplier payment', 'Demo card settlement'][i],
        category: i === 1 ? 'Suppliers' : 'Sales', reference: `DEMO-UI-${date}-${i + 1}`,
        date, status: day === 0 && i === 1 ? 'pending' : day === 1 && i === 2 ? 'reversed' : 'completed',
        notes: 'Sample ledger entry for UI preview; not an actual bank movement.', recordedBy: String(admin._id),
      });
    }
  }
  return rows;
}
module.exports = { buildFinancePreview, previewId, dateKey };
