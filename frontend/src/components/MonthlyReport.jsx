import React, { useState, useEffect } from "react";
import axios from "axios";
import { Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
} from "chart.js";
import { FaMoneyBillWave, FaTruckLoading, FaFileInvoiceDollar, FaUserTie, FaChartPie, FaBalanceScale, FaGift, FaTools } from "react-icons/fa";
import API_BASE_URL from "../api.js";
import PageHero from "./PageHero";
import { FaChartBar as HeroIcon } from "react-icons/fa";
import { useTheme } from "../context/ThemeContext";
import PageSkeleton from "./Skeleton";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);


const MonthlyReport = () => {
  const { theme, accentColor, chartColors } = useTheme();
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const [from, setFrom] = useState(today.slice(0, 8) + '01');
  const [to, setTo] = useState(today);
  const [range, setRange] = useState({ from: today.slice(0, 8) + '01', to: today });
  const [error, setError] = useState('');

  const symbol = localStorage.getItem("currencySymbol") || "$";


  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError('');
    axios.get(`${API_BASE_URL}/api/auth/report/monthly`, { params: { startDate: range.from, endDate: range.to }, headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }, signal: controller.signal })
      .then(({ data }) => setReportData(data))
      .catch(e => { if (!axios.isCancel(e)) { setReportData(null); setError(e.response?.data?.error || 'Could not load report. Please try again.'); } })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [range]);
  const allDates = [];
  if (reportData) for (let day = new Date(`${reportData.startDate}T00:00:00Z`); day <= new Date(`${reportData.endDate}T00:00:00Z`); day.setUTCDate(day.getUTCDate() + 1)) allDates.push(day.toISOString().slice(0, 10));
  const data = reportData || {};
  const incomeData = allDates.map(date => data.monthlyIncome?.[date] || 0);
  const supplierExpenseData = allDates.map(date => data.monthlySupplierExpenses?.[date] || 0);
  const billData = allDates.map(date => data.monthlyBills?.[date] || 0);
  const salaryData = allDates.map(date => data.monthlySalaries?.[date] || 0);

  const totalSupplierExpenses = supplierExpenseData.reduce((a, b) => a + b, 0);
  const totalBills = billData.reduce((a, b) => a + b, 0);
  const totalSalaries = salaryData.reduce((a, b) => a + b, 0);

  // ✅ Update summary calculations
  const otherIncomeData = allDates.map(date => data.monthlyOtherIncome?.[date] || 0);
  const otherExpenseData = allDates.map(date => data.monthlyOtherExpenses?.[date] || 0);

  const totalOtherIncome = otherIncomeData.reduce((a, b) => a + b, 0);
  const totalOtherExpenses = otherExpenseData.reduce((a, b) => a + b, 0);

  const totalExpenses =
    totalSupplierExpenses +
    totalBills +
    totalSalaries +
    totalOtherExpenses;

  const totalIncome = incomeData.reduce((a, b) => a + b, 0) + totalOtherIncome;
  const netProfit = totalIncome - totalExpenses;



  const chartData = {
    labels: allDates,
    datasets: [
      {
        label: `Income (${symbol})`,
        backgroundColor: accentColor,
        borderColor: "rgba(75,192,192,1)",
        borderWidth: 0,
        data: incomeData
      },
      {
        label: "Suppliers",
        backgroundColor: chartColors[1],
        borderColor: "rgba(255,99,132,1)",
        borderWidth: 0,
        data: supplierExpenseData
      },
      {
        label: `Other Income (${symbol})`,
        backgroundColor: chartColors[2],
        borderColor: "rgba(153, 102, 255, 1)",
        borderWidth: 0,
        data: otherIncomeData
      },
      {
        label: "Kitchen Bills",
        backgroundColor: chartColors[3],
        borderColor: "rgba(255,206,86,1)",
        borderWidth: 0,
        data: billData
      },
      {
        label: "Salaries",
        backgroundColor: chartColors[4],
        borderColor: "rgba(54,162,235,1)",
        borderWidth: 0,
        data: salaryData
      },
      {
        label: "Other Expenses",
        backgroundColor: chartColors[5],
        borderColor: "rgba(255, 159, 64, 1)",
        borderWidth: 0,
        data: otherExpenseData
      }
    ]
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    datasets: { bar: { maxBarThickness: 12, borderRadius: 3, borderWidth: 0 } },
    scales: {
      x: { grid: { display: false }, ticks: { maxTicksLimit: 10, maxRotation: 0, font: { size: 10 } } },
      y: { beginAtZero: true, ticks: { maxTicksLimit: 5, font: { size: 11 } } }
    },
    plugins: {
      legend: { position: "bottom", labels: { usePointStyle: true, boxWidth: 7, padding: 12, font: { size: 10 } } },
      title: {
        display: true,
        text: `Daily report: ${range.from} to ${range.to}`
      }
    }
  };


  return (
    <div className="container my-4">
      <PageHero icon={HeroIcon} title="Daily Income & Expense Report" subtitle="Select one day or a date range. Reporting timezone: Asia/Colombo." />

      <form className="d-flex flex-wrap gap-3 align-items-end mb-4" onSubmit={e => { e.preventDefault(); setRange({ from, to }); }}>
        <label>From<input required type="date" className="form-control" value={from} max={to} onChange={e => setFrom(e.target.value)} /></label>
        <label>To<input required type="date" className="form-control" value={to} min={from} onChange={e => setTo(e.target.value)} /></label>
        <button className="btn btn-primary" disabled={loading || !from || !to || from > to}>Apply range</button>
        <button type="button" className="btn btn-light" disabled={loading} onClick={() => { setFrom(today); setTo(today); setRange({ from: today, to: today }); }}>Today</button>
        <button type="button" className="btn btn-light" disabled={loading} onClick={() => { const start = today.slice(0, 8) + '01'; setFrom(start); setTo(today); setRange({ from: start, to: today }); }}>This month</button>
      </form>
      {error && <div role="alert" className="alert alert-danger">{error}</div>}
      {loading ? <PageSkeleton kpis={4} rows={6} cols={5} /> : reportData && <>
      {/* Chart */}
      <div className="mb-5 p-3 border rounded bg-white shadow-sm">
        <div className="chart-frame chart-frame-monthly"><Bar key={`${theme}-${chartColors.join()}`} data={chartData} options={options} /></div>
      </div>

      {/* Summary Stats */}

      <div className="summary-stats my-5">
        <h4 className="mb-4">Summary - {range.from} to {range.to}</h4>

        <div className="row g-4">
          {/* Total Income */}
          <div className="col-md-4">
            <div className="system-summary-card system-featured-card">
              <div className="d-flex align-items-center">
                <FaMoneyBillWave size={30} className="text-primary me-3" />
                <div>
                  <small className="text-muted">Total Income</small>
                  <h5 className="mb-0">{symbol}{totalIncome.toFixed(2)}</h5>
                </div>
              </div>
            </div>
          </div>

          {/* Total Expenses */}
          <div className="col-md-4">
            <div className="system-summary-card">
              <div className="d-flex align-items-center">
                <FaChartPie size={30} className="text-primary me-3" />
                <div>
                  <small className="text-muted">Total Expenses</small>
                  <h5 className="mb-0">{symbol}{totalExpenses.toFixed(2)}</h5>
                </div>
              </div>
            </div>
          </div>

          {/* Net Profit */}
          <div className="col-md-4">
            <div className="system-summary-card">
              <div className="d-flex align-items-center">
                <FaBalanceScale size={30} className={`${netProfit >= 0 ? 'text-primary' : 'text-danger'} me-3`} />
                <div>
                  <small className="text-muted">Net Profit</small>
                  <h5 className={`mb-0 ${netProfit >= 0 ? 'text-primary' : 'text-danger'}`}>
                    {symbol}{netProfit.toFixed(2)}
                  </h5>
                </div>
              </div>
            </div>
          </div>

          {/* Other Income */}
          <div className="col-md-4">
            <div className="system-summary-card">
              <div className="d-flex align-items-center">
                <FaGift size={30} className="text-primary me-3" />
                <div>
                  <small className="text-muted">Other Income</small>
                  <h5 className="mb-0">{symbol}{totalOtherIncome.toFixed(2)}</h5>
                </div>
              </div>
            </div>
          </div>

          {/* Other Expenses */}
          <div className="col-md-4">
            <div className="system-summary-card">
              <div className="d-flex align-items-center">
                <FaTools size={30} className="text-primary me-3" />
                <div>
                  <small className="text-muted">Other Expenses</small>
                  <h5 className="mb-0">{symbol}{totalOtherExpenses.toFixed(2)}</h5>
                </div>
              </div>
            </div>
          </div>

          {/* Supplier Expenses */}
          <div className="col-md-4">
            <div className="system-summary-card">
              <div className="d-flex align-items-center">
                <FaTruckLoading size={30} className="text-primary me-3" />
                <div>
                  <small className="text-muted">Supplier Expenses</small>
                  <h5 className="mb-0">{symbol}{totalSupplierExpenses.toFixed(2)}</h5>
                </div>
              </div>
            </div>
          </div>

          {/* Utility Bills */}
          <div className="col-md-4">
            <div className="system-summary-card">
              <div className="d-flex align-items-center">
                <FaFileInvoiceDollar size={30} className="text-primary me-3" />
                <div>
                  <small className="text-muted">Kitchen Bills</small>
                  <h5 className="mb-0">{symbol}{totalBills.toFixed(2)}</h5>
                </div>
              </div>
            </div>
          </div>

          {/* Salaries */}
          <div className="col-md-4">
            <div className="system-summary-card">
              <div className="d-flex align-items-center">
                <FaUserTie size={30} className="text-primary me-3" />
                <div>
                  <small className="text-muted">Salaries</small>
                  <h5 className="mb-0">{symbol}{totalSalaries.toFixed(2)}</h5>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>



      {/* Daily Breakdown Table */}
      <h4 className="mt-4 mb-3">Daily Breakdown</h4>
      <div className="table-responsive data-card">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Date</th>
              <th>Income ({symbol})</th>
              <th>Other Income ({symbol})</th> {/* ✅ NEW */}
              <th>Suppliers ({symbol})</th>
              <th>Bills ({symbol})</th>
              <th>Salaries ({symbol})</th>
              <th>Other Expenses ({symbol})</th> {/* ✅ NEW */}
              <th>Total Exp ({symbol})</th>
              <th>Net ({symbol})</th>
            </tr>
          </thead>
          <tbody>
            {allDates.map((date, idx) => {
              const income = incomeData[idx].toFixed(2);
              const otherIncome = otherIncomeData[idx].toFixed(2); // ✅ NEW
              const supplier = supplierExpenseData[idx].toFixed(2);
              const bill = billData[idx].toFixed(2);
              const salary = salaryData[idx].toFixed(2);
              const otherExpense = otherExpenseData[idx].toFixed(2); // ✅ NEW

              const total = (
                parseFloat(supplier) +
                parseFloat(bill) +
                parseFloat(salary) +
                parseFloat(otherExpense) // ✅ NEW
              ).toFixed(2);

              const net = (
                parseFloat(income) +
                parseFloat(otherIncome) - // ✅ NEW
                parseFloat(total)
              ).toFixed(2);

              return (
                <tr key={idx}>
                  <td>{date}</td>
                  <td>{symbol}{income}</td>
                  <td>{symbol}{otherIncome}</td> {/* ✅ NEW */}
                  <td>{symbol}{supplier}</td>
                  <td>{symbol}{bill}</td>
                  <td>{symbol}{salary}</td>
                  <td>{symbol}{otherExpense}</td> {/* ✅ NEW */}
                  <td>{symbol}{total}</td>
                  <td className={net >= 0 ? "text-success" : "text-danger"}>
                    {symbol}{net}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      </>}
    </div>
  );
};

export default MonthlyReport;