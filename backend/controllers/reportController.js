const Order = require("../models/Order");
const Expense = require("../models/Expense");
const KitchenBill = require("../models/KitchenBill");
const Salary = require("../models/Salary");
const OtherIncome = require("../models/OtherIncome");
const OtherExpense = require("../models/OtherExpense");

// GET /api/auth/report/monthly?month=7&year=2024
exports.getMonthlyReport = async (req, res) => {
  let range;
  try { range = require('../utils/reportRange').reportRange(req.query); }
  catch (error) { return res.status(400).json({ error: error.message }); }
  const { start, end, startDate, endDate } = range;
  try {
    const [
      orders,
      supplierExpenses,
      kitchenBills,
      salaries,
      otherIncomes,
      otherExpenses
    ] = await Promise.all([
      Order.find({ createdAt: { $gte: start, $lte: end } }).select("totalPrice createdAt").lean(),
      Expense.find({ date: { $gte: start, $lte: end } }).select("amount date").lean(),
      KitchenBill.find({ date: { $gte: start, $lte: end } }).select("amount date").lean(),
      Salary.find({ date: { $gte: start, $lte: end } }).select("total date").lean(),
      OtherIncome.find({ date: { $gte: start, $lte: end } }).select("amount date").lean(),
      OtherExpense.find({ date: { $gte: start, $lte: end } }).select("amount date").lean()
    ]);

    // Helper: group by day
    const groupByDay = (data, valueKey = "amount", dateKey = "createdAt") => {
      const result = {};
      for (let i = 0; i < data.length; i++) {
        const item = data[i];
        if (!item[dateKey]) continue;
        const date = require('../utils/reportRange').localDate(item[dateKey]);
        result[date] = (result[date] || 0) + (item[valueKey] || 0);
      }
      return result;
    };

    const monthlyIncome = groupByDay(orders, "totalPrice", "createdAt");
    const monthlySupplierExpenses = groupByDay(supplierExpenses, "amount", "date");
    const monthlyBills = groupByDay(kitchenBills, "amount", "date");
    const monthlySalaries = groupByDay(salaries, "total", "date");
    const monthlyOtherIncome = groupByDay(otherIncomes, "amount", "date");
    const monthlyOtherExpenses = groupByDay(otherExpenses, "amount", "date");

    res.json({
      startDate, endDate, timezone: "Asia/Colombo",
      monthlyIncome,
      monthlyOtherIncome,
      monthlySupplierExpenses,
      monthlyBills,
      monthlySalaries,
      monthlyOtherExpenses
    });
  } catch (err) {
    console.error("Failed to generate report:", err.message);
    res.status(500).json({ error: "Internal server error" });
  }
};