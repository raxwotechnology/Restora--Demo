function money(value, positive = false) {
  const number = Number(value);
  if (!['string', 'number'].includes(typeof value) || (typeof value === 'string' && !/^-?\d+(\.\d{1,2})?$/.test(value)) || !Number.isFinite(number) || Math.abs(number) > 1e12 || (positive && number < 0.01) || Math.abs(number * 100 - Math.round(number * 100)) > 0.001) {
    throw new Error('Enter a valid amount with up to two decimal places.');
  }
  return Math.round(number * 100) / 100;
}
function dateOnly(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0, 10) !== value) throw new Error('Enter a valid transaction date.');
  return value;
}
module.exports = { money, dateOnly };
