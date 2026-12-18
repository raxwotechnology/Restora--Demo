// Monetary fields only: never scale IDs, counts, stock, percentages or hours.
const fields = new Set(`price unitPrice charge cost netProfit subtotal serviceCharge deliveryCharge totalPrice amount basicSalary otHourRate otRate otAmount total cash card bank bankTransfer totalPaid changeDue cashdue startingCash totalCashFromOrders expectedClosingCash actualClosingCash discrepancy totalIncome totalOtherIncome totalSupplierExpenses totalBills totalSalaries totalOtherExpenses totalCost totaldeliveryOrdersIncome totalOrdersIncome totalOrdersNetIncome totalServiceChargeIncome totalServiceCharge totalCharge totalSpent closingCash forwardBalance totalCashIns totalCashOuts`.split(' '));
const series = new Set('monthlyIncome monthlyOtherIncome monthlySupplierExpenses monthlyBills monthlySalaries monthlyOtherExpenses income otherIncome supplierExpenses utilityBills salaries otherExpenses'.split(' '));
function convertMoney(value, rate, key = '', moneySeries = false) {
  if (!Number.isFinite(rate) || rate <= 0) throw new Error('Invalid exchange rate');
  if (value == null || value instanceof Date) return value;
  if (typeof value === 'number') return (fields.has(key) || moneySeries) ? value * rate : value;
  if (typeof value === 'string') return fields.has(key) && value.trim() && Number.isFinite(Number(value)) ? String(Number(value) * rate) : value;
  if (Array.isArray(value)) return value.map(v => convertMoney(v, rate, key, moneySeries || series.has(key)));
  if (typeof value !== 'object') return value;
  return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, convertMoney(v, rate, k, moneySeries || series.has(key))]));
}
module.exports = { convertMoney };
