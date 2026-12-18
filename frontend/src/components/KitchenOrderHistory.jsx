import React, { useEffect, useState } from "react";
import axios from "axios";
import API_BASE_URL from "../api.js";
import PageHero from "./PageHero";
import { FaHistory as HeroIcon } from "react-icons/fa";
import EmptyState from "./EmptyState";
import { FaHistory as EmptyFaHistory } from "react-icons/fa";

const KitchenOrderHistory = () => {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const fetchOrders = async () => {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API_BASE_URL}/api/auth/orders?limit=200`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Handle both cases (plain array or paginated object)
      setOrders(res.data.orders || res.data);
    };

    fetchOrders();

    const interval = setInterval(fetchOrders, 30000); // auto-refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const completedOrders = orders.filter(
    (order) => order.status === "Ready" || order.status === "Completed"
  );

  return (
    <div className="container py-4">
      <PageHero icon={HeroIcon} title="Kitchen - Order History" />

      <div className="table-responsive data-card">
        <table className="table table-hover align-middle mb-0">
          <thead>
            <tr>
              <th>Date</th>
              <th>Status</th>
              <th>Customer</th>
              <th>Items</th>
              <th>Table No / Takeaway</th>
            </tr>
          </thead>
          <tbody>
            {completedOrders.length === 0 ? (
              <tr>
                <td colSpan="5"><EmptyState compact icon={EmptyFaHistory} title="No completed orders yet" text="Orders marked as ready will appear here." /></td>
              </tr>
            ) : (
              completedOrders.map((order) => (
                <tr key={order._id}>
                  <td>{new Date(order.date).toLocaleString()}</td>
                  <td>
                    <span
                      className={`badge px-3 py-2 rounded-pill fw-semibold ${order.status === "Ready"
                        ? "bg-success"
                        : "bg-primary"
                        }`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td>{order.customerName || "Walk-in"}</td>
                  <td>
                    <ul className="mb-0">
                      {order.items.map((item, idx) => (
                        <li key={idx}>
                          {item.name} <span className="text-muted">x{item.quantity}</span>
                        </li>
                      ))}
                    </ul>
                  </td>
                  <td>
                    {order.tableNo > 0
                      ? <span className="badge bg-primary">Table {order.tableNo} </span>
                      : <span className="badge bg-info text-dark">Takeaway</span>}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default KitchenOrderHistory;
