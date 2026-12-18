function normalizeSmsPhone(value) {
  let phone = String(value || '').trim().replace(/[\s().-]/g, '');
  if (/^07\d{8}$/.test(phone)) phone = '+94' + phone.slice(1);
  else if (/^947\d{8}$/.test(phone)) phone = '+' + phone;
  else if (/^00947\d{8}$/.test(phone)) phone = '+' + phone.slice(2);
  return /^\+947\d{8}$/.test(phone) ? phone : null;
}

function buildSmsAudience(customers) {
  const seen = new Set();
  const recipients = [];
  let invalid = 0, duplicates = 0;
  for (const customer of customers) {
    const phone = normalizeSmsPhone(customer.phone);
    if (!phone) { invalid++; continue; }
    if (seen.has(phone)) { duplicates++; continue; }
    seen.add(phone);
    recipients.push({ customerId: String(customer._id), name: customer.name || 'Customer', phone });
  }
  return { recipients, invalid, duplicates, totalCustomers: customers.length };
}

function bulkOutcome(data, total) {
  if (data?.success === false) return { status: 'rejected', acceptedCount: 0 };
  if (data?.success !== true || data?.data?.status !== 'success') return { status: 'unknown' };
  if (data.data.no_of_recipients == null || data.data.no_of_recipients === '') return { status: 'unknown' };
  const count = Number(data.data.no_of_recipients);
  if (!Number.isInteger(count) || count < 0 || count > total) return { status: 'unknown' };
  return { status: count === total ? 'accepted' : count === 0 ? 'rejected' : 'partial', acceptedCount: count };
}
module.exports = { normalizeSmsPhone, buildSmsAudience, bulkOutcome };
