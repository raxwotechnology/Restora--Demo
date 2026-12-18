import React, { useEffect, useState } from "react";
import axios from "axios";
import API_BASE_URL from "../api.js";
import PageHero from "./PageHero";
import { FaClipboardList as HeroIcon } from "react-icons/fa";
import { notify } from "../utils/dialogs";
import EmptyState from "./EmptyState";
import { FaClipboardList as EmptyFaClipboardList } from "react-icons/fa";

const AdminKitchenRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load all kitchen requests
  useEffect(() => {
    const fetchRequests = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`${API_BASE_URL}/api/auth/kitchen/requests`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setRequests(res.data);
      } catch (err) {
        notify("Failed to load requests");
      } finally {
        setLoading(false);
      }
    };
    fetchRequests();
  }, []);

  // Handle status change
  const handleStatusChange = async (id, newStatus) => {
    try {
      const token = localStorage.getItem("token");
      const res = await axios.put(
        `${API_BASE_URL}/api/auth/kitchen/request/${id}/status`,
        { status: newStatus },
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      setRequests(
        requests.map((r) => (r._id === id ? res.data : r))
      );
    } catch (err) {
      notify("Failed to update request status");
    }
  };

  if (loading) return <p>Loading requests...</p>;

  return (
    <div className="container py-4">
      <PageHero icon={HeroIcon} title="Kitchen Supply Requests" />

      {loading ? (
        <p className="text-info">🔄 Loading requests...</p>
      ) : requests.length === 0 ? (
        <EmptyState icon={EmptyFaClipboardList} title="No supply requests" text="Requests from the kitchen team will show up here." />
      ) : (
        <div className="table-responsive data-card">
          <table className="table table-hover align-middle mb-0">
            <thead>
              <tr className="text-center">
                <th>Date</th>
                <th>Requested By</th>
                <th>Item</th>
                <th>Quantity</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {requests.map((req, idx) => (
                <tr key={idx}>
                  <td>{new Date(req.date).toLocaleDateString()}</td>
                  <td>
                    {req.requestedBy?.name || "Unknown"}
                    <span className="text-muted small ms-1">
                      ({req.requestedBy?.role || "—"})
                    </span>
                  </td>
                  <td>{req.item}</td>
                  <td>
                    {req.quantity} {req.unit}
                  </td>
                  <td className="text-center">
                    <span
                      className={`badge rounded-pill px-3 py-2 fw-semibold ${req.status === "Pending"
                        ? "bg-warning text-dark"
                        : req.status === "Approved"
                          ? "bg-success"
                          : "bg-danger"
                        }`}
                    >
                      {req.status}
                    </span>
                  </td>
                  <td className="text-center">
                    {req.status === "Pending" ? (
                      <div className="d-flex justify-content-center gap-2">
                        <button
                          className="btn btn-sm btn-success"
                          onClick={() => handleStatusChange(req._id, "Approved")}
                        >
                          ✅ Approve
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => handleStatusChange(req._id, "Rejected")}
                        >
                          ❌ Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-muted small">No action available</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

};

export default AdminKitchenRequests;