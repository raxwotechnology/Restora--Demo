// src/components/AdminSignupKey.jsx
import React, { useState, useEffect } from "react";
import axios from "axios";
import API_BASE_URL from "../api.js";
import PageHero from "./PageHero";
import { FaKey as HeroIcon } from "react-icons/fa";
import EmptyState from "./EmptyState";
import { FaKey as EmptyFaKey } from "react-icons/fa";

const AdminSignupKey = () => {
  const [keys, setKeys] = useState([]);
  const [newKey, setNewKey] = useState("");

  // Load keys
  useEffect(() => {
    const fetchKeys = async () => {
      const token = localStorage.getItem("token");
      const res = await axios.get(`${API_BASE_URL}/api/auth/signup-keys`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setKeys(res.data);
    };
    fetchKeys();
  }, []);

  // Generate new key
  const generateKey = async () => {
    const token = localStorage.getItem("token");
    const res = await axios.post(
      `${API_BASE_URL}/api/auth/generate-key`,
      {},
      {
        headers: { Authorization: `Bearer ${token}` },
      }
    );
    setKeys([...keys, res.data]);
  };

  // Delete key
  const deleteKey = async (id) => {
    const token = localStorage.getItem("token");
    await axios.delete(`${API_BASE_URL}/api/auth/signup-key/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    setKeys(keys.filter((key) => key._id !== id));
  };

  return (
    <div className="container my-5">
      <PageHero icon={HeroIcon} title="Signup Keys" subtitle="Manage registration keys for new staff" />

      <div className="d-flex justify-content-center mb-4">
        <button className="btn btn-primary" onClick={generateKey}>
          Generate New Key
        </button>
      </div>

      {keys.length === 0 ? (
        <EmptyState icon={EmptyFaKey} title="No signup keys" text="Generate a key to let new staff register." />
      ) : (
        <ul className="list-group shadow rounded">
          {keys.map((key) => (
            <li
              key={key._id}
              className="list-group-item d-flex justify-content-between align-items-center"
            >
              <code className="text-break">{key.key}</code>
              <button
                className="btn btn-sm btn-danger"
                onClick={() => deleteKey(key._id)}
              >
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default AdminSignupKey;