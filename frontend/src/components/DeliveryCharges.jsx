// src/components/DeliveryCharges.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import { toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";
import API_BASE_URL from "../api.js";
import PageHero from "./PageHero";
import { FaTruck as HeroIcon } from "react-icons/fa";
import { confirmDialog } from "../utils/dialogs";
import EmptyState from "./EmptyState";
import { FaTruck as EmptyFaTruck } from "react-icons/fa";

const DeliveryCharges = () => {
  const [charges, setCharges] = useState([]);
  const [form, setForm] = useState({ placeName: "", charge: "" });
  const [editingId, setEditingId] = useState(null);

  const symbol = localStorage.getItem("currencySymbol") || "$";

  useEffect(() => {
    fetchCharges();
  }, []);

  const fetchCharges = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.get(
        `${API_BASE_URL}/api/auth/delivery-charges`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setCharges(res.data);
    } catch (err) {
      toast.error("Failed to load delivery charges");
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const { placeName, charge } = form;

    if (!placeName.trim() || charge === "" || parseFloat(charge) < 0) {
      toast.error("Valid place name and charge required");
      return;
    }

    try {
      const token = localStorage.getItem("token");
      const payload = {
        ...(editingId && { id: editingId }),
        placeName: placeName.trim(),
        charge: parseFloat(charge)
      };

      await axios.post(
        `${API_BASE_URL}/api/auth/delivery-charges`,
        payload,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      toast.success(editingId ? "Delivery charge updated!" : "Delivery charge added!");
      setForm({ placeName: "", charge: "" });
      setEditingId(null);
      fetchCharges();
    } catch (err) {
      const msg = err.response?.data?.error || "Operation failed";
      toast.error(msg);
    }
  };

  const startEdit = (charge) => {
    setForm({ placeName: charge.placeName, charge: charge.charge });
    setEditingId(charge._id);
  };

  const handleDelete = async (id) => {
    if (!await confirmDialog({ title: "Delete record", message: "Delete this delivery charge?", confirmText: "Delete" })) return;

    try {
      const token = localStorage.getItem("token");
      await axios.delete(
        `${API_BASE_URL}/api/auth/delivery-charges/${id}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      toast.success("Deleted successfully");
      fetchCharges();
    } catch (err) {
      toast.error("Failed to delete");
    }
  };

  return (
    <div className="container py-4">
      <PageHero icon={HeroIcon} title="Delivery Charges" />

      {/* Form */}
      <form onSubmit={handleSubmit} className="p-4 bg-white border rounded shadow-sm mb-5">
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label fw-semibold">Delivery Place</label>
            <input
              type="text"
              name="placeName"
              value={form.placeName}
              onChange={handleChange}
              className="form-control"
              placeholder="e.g., Downtown, Airport, Suburb"
              required
            />
          </div>
          <div className="col-md-6">
            <label className="form-label fw-semibold">Charge ({symbol})</label>
            <input
              type="number"
              name="charge"
              value={form.charge}
              onChange={handleChange}
              step="0.01"
              min="0"
              className="form-control"
              placeholder="e.g., 5.99"
              required
            />
          </div>
          <div className="col-12 mt-3">
            <button
              type="submit"
              className={`btn ${editingId ? "btn-warning" : "btn-success"} py-2 fs-5`}
            >
              {editingId ? "✏️ Update Charge" : "➕ Add Delivery Charge"}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-outline-secondary mt-2"
                onClick={() => {
                  setForm({ placeName: "", charge: "" });
                  setEditingId(null);
                }}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Charges List */}
      <div className="mt-4">
        <h4 className="mb-3 text-secondary">Configured Delivery Places ({charges.length})</h4>
        {charges.length === 0 ? (
          <EmptyState icon={EmptyFaTruck} title="No delivery charges" text="Add a delivery place and its charge using the form above." />
        ) : (
          <div className="table-responsive data-card">
            <table className="table align-middle">
              <thead className="table-success">
                <tr>
                  <th>Place Name</th>
                  <th>Charge</th>
                  <th className="text-center">Actions</th>
                </tr>
              </thead>
              <tbody>
                {charges.map((dc) => (
                  <tr key={dc._id}>
                    <td>{dc.placeName}</td>
                    <td>{symbol}{dc.charge.toFixed(2)}</td>
                    <td className="text-center">
                      <div className="d-flex gap-2">
                        <button
                          className="btn btn-sm btn-warning me-2"
                          onClick={() => startEdit(dc)}
                        >
                          ✏️ Edit
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleDelete(dc._id)}
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default DeliveryCharges;