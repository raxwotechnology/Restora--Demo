// src/components/OtherExpenses.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import API_BASE_URL from "../api.js";
import PageHero from "./PageHero";
import { FaWallet as HeroIcon } from "react-icons/fa";
import { notify } from "../utils/dialogs";
import { confirmDialog } from "../utils/dialogs";
import EmptyState from "./EmptyState";
import { FaWallet as EmptyFaWallet } from "react-icons/fa";

const OtherExpenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [newExpense, setNewExpense] = useState({
    category: "Marketing",
    amount: "",
    description: "",
    date: new Date().toISOString().split("T")[0],
    paymentMethod: "Cash"
  });

  const [editingExpense, setEditingExpense] = useState(null);
  const [editData, setEditData] = useState({ ...newExpense });
  const [loading, setLoading] = useState(false);

  // Load all expenses on mount
  useEffect(() => {
    fetchExpenses();
  }, []);

  const fetchExpenses = async () => {
    const token = localStorage.getItem("token");

    try {
      const res = await axios.get(`${API_BASE_URL}/api/auth/expense/other`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setExpenses(res.data);
    } catch (err) {
      console.error("Failed to load expenses:", err.message);
      toast.error("Failed to load other expenses");
    }
  };

  // Handle form input change
  const handleChange = (e) =>
    setNewExpense({ ...newExpense, [e.target.name]: e.target.value });

  // Submit new expense
  const handleSubmit = async (e) => {
    e.preventDefault();

    const { category, amount, date } = newExpense;

    if (!category || !amount || !date) {
      notify("Category, Amount, and Date are required");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const res = await axios.post(
        `${API_BASE_URL}/api/auth/expense/other`,
        newExpense,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      setExpenses([res.data, ...expenses]);
      setNewExpense({
        category: "Marketing",
        amount: "",
        description: "",
        date: new Date().toISOString().split("T")[0],
        paymentMethod: "Cash"
      });

      toast.success("Expense added successfully!");
    } catch (err) {
      console.error("Add failed:", err.response?.data || err.message);
      toast.error("Failed to add expense");
    }
  };

  // Get currency from localStorage
  const symbol = localStorage.getItem("currencySymbol") || "$";

  // Open edit modal
  const openEditModal = (expense) => {
    setEditingExpense(expense._id);
    setEditData({
      category: expense.category,
      amount: expense.amount,
      description: expense.description,
      date: new Date(expense.date).toISOString().split("T")[0],
      paymentMethod: expense.paymentMethod || "Cash"
    });
  };

  // Handle edit input change
  const handleEditChange = (e) =>
    setEditData({ ...editData, [e.target.name]: e.target.value });

  // Save updated expense
  const handleUpdate = async (e) => {
    e.preventDefault();

    const { category, amount, date } = editData;

    if (!category || !amount || !date) {
      notify("All fields are required");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(
        `${API_BASE_URL}/api/auth/expense/other/${editingExpense}`,
        editData,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setExpenses(expenses.map((e) => (e._id === editingExpense ? res.data : e)));
      setEditingExpense(null);
      toast.success("Expense updated!");
    } catch (err) {
      console.error("Update failed:", err.response?.data || err.message);
      toast.error("Failed to update expense");
    }
  };

  // Delete an expense
  const handleDelete = async (id) => {
    const confirmDelete = await confirmDialog({ title: "Delete record", message: "Are you sure you want to delete this expense?", confirmText: "Delete" });
    if (!confirmDelete) return;

    try {
      const token = localStorage.getItem("token");
      await axios.delete(`${API_BASE_URL}/api/auth/expense/other/${id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      setExpenses(expenses.filter((expense) => expense._id !== id));
      toast.success("Expense deleted");
    } catch (err) {
      console.error("Delete failed:", err.response?.data || err.message);
      toast.error("Failed to delete expense");
    }
  };

  return (
    <div className="container py-4">
      <PageHero icon={HeroIcon} title="Other Expenses" />

      {/* Add Expense Form */}
      <form onSubmit={handleSubmit} className="p-4 bg-white border rounded shadow-sm mb-5">
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Expense Category</label>
            <select
              name="category"
              value={newExpense.category}
              onChange={handleChange}
              className="form-select"
            >
              <option>Marketing</option>
              <option>Admin Supplies</option>
              <option>Repairs & Maintenance</option>
              <option>Software/Subscription</option>
              <option>Training</option>
              <option>Other</option>
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Amount ({symbol})</label>
            <input
              type="number"
              name="amount"
              value={newExpense.amount}
              onChange={handleChange}
              step="0.01"
              placeholder="e.g., 150"
              className="form-control"
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Payment Method</label>
            <select
              name="paymentMethod"
              value={newExpense.paymentMethod}
              onChange={handleChange}
              className="form-select"
            >
              <option value="Cash">Cash</option>
              <option value="Credit Card">Credit Card</option>
              <option value="Debit Card">Debit Card</option>
              <option value="Bank Transfer">Bank Transfer</option>
              <option value="Cheque">Cheque</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Date</label>
            <input
              type="date"
              name="date"
              value={newExpense.date}
              onChange={handleChange}
              className="form-control"
              required
            />
          </div>
          <div className="col-12 mt-3">
            <label className="form-label fw-semibold">Description</label>
            <textarea
              name="description"
              value={newExpense.description}
              onChange={handleChange}
              rows="2"
              className="form-control"
            />
          </div>
          <div className="col-12 mt-3">
            <button type="submit" className="btn btn-primary py-2 fs-5">
              + Add Expense
            </button>
          </div>
        </div>
      </form>

      {/* Edit Modal */}
      {editingExpense && (
        <div
          className="modal fade show d-block"
          tabIndex="-1"
          style={{ backgroundColor: "rgba(0,0,0,0.5)" }}
        >
          <div className="modal-dialog">
            <div className="modal-content rounded shadow">
              <div className="modal-header bg-danger text-white">
                <h5 className="modal-title">Edit Expense</h5>
                <button
                  type="button"
                  className="btn-close btn-close-white"
                  onClick={() => setEditingExpense(null)}
                />
              </div>
              <div className="modal-body">
                <form onSubmit={handleUpdate}>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Expense Category</label>
                    <select
                      name="category"
                      value={editData.category}
                      onChange={handleEditChange}
                      className="form-select"
                    >
                      <option>Marketing</option>
                      <option>Admin Supplies</option>
                      <option>Repairs & Maintenance</option>
                      <option>Software/Subscription</option>
                      <option>Training</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Amount ({symbol})</label>
                    <input
                      type="number"
                      name="amount"
                      value={editData.amount}
                      onChange={handleEditChange}
                      step="0.01"
                      className="form-control"
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Payment Method</label>
                    <select
                      name="paymentMethod"
                      value={editData.paymentMethod}
                      onChange={handleEditChange}
                      className="form-select"
                    >
                      <option value="Cash">Cash</option>
                      <option value="Credit Card">Credit Card</option>
                      <option value="Debit Card">Debit Card</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Cheque">Cheque</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Date</label>
                    <input
                      type="date"
                      name="date"
                      value={editData.date.split("T")[0]}
                      onChange={handleEditChange}
                      className="form-control"
                      required
                    />
                  </div>
                  <div className="mb-3">
                    <label className="form-label fw-semibold">Description</label>
                    <textarea
                      name="description"
                      value={editData.description}
                      onChange={handleEditChange}
                      rows="2"
                      className="form-control"
                    />
                  </div>
                  <div className="d-flex gap-2">
                    <button type="submit" className="btn btn-primary">
                      Save Changes
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => handleDelete(editingExpense)}
                    >
                      Delete
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Expenses Table */}
      <div className="mt-4">
        <h4 className="mb-3 text-secondary">Recent Expenses</h4>
        <div className="table-responsive data-card">
          <table className="table align-middle mb-0">
            <thead>
              <tr>
                <th>Date</th>
                <th>Category</th>
                <th>Amount</th>
                <th>Payment Method</th>
                <th>Description</th>
                <th className="text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan="6"><EmptyState compact icon={EmptyFaWallet} title="No expenses recorded" text="Add an expense using the form above." /></td>
                </tr>
              ) : (
                expenses.map(expense => (
                  <tr key={expense._id}>
                    <td>{new Date(expense.date).toLocaleDateString()}</td>
                    <td>{expense.category}</td>
                    <td>{symbol}{expense.amount.toFixed(2)}</td>
                    <td>{expense.paymentMethod || "Cash"}</td>
                    <td>{expense.description || "-"}</td>
                    <td className="text-center">
                      <div className="d-flex gap-2">
                        <button
                          className="btn btn-sm btn-outline-secondary me-2"
                          onClick={() => openEditModal(expense)}
                          title="Edit Expense"
                        >
                          ✏️ Edit
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(expense._id)}
                          title="Delete Expense"
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default OtherExpenses;