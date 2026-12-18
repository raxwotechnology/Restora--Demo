import React, { useState } from "react";
import axios from "axios";
import { useParams } from "react-router-dom";
import API_BASE_URL from "../api.js";
import LogoFull from "../upload/logo-full.png";
import "./LoginStyles.css";
import ThemeToggle from "./ThemeToggle";

const ResetPassword = () => {
  const { token } = useParams(); // Get token from URL
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      setMessage("Passwords do not match");
      return;
    }

    try {
      const res = await axios.post(
        `${API_BASE_URL}/api/auth/reset-password/${token}`,
        {
          newPassword: password
        }
      );

      setMessage(res.data.message);
    } catch (err) {
      setMessage(err.response?.data?.error || "Failed to reset password");
    }
  };

  return (
    <div className="auth-page">
      <ThemeToggle className="theme-toggle-floating" />
     <div className="auth-card">
      <img src={LogoFull} alt="Restora" className="auth-card-logo" />
      <h2 className="auth-card-title">Reset Password</h2>
      <form onSubmit={handleSubmit} className="mt-3">
        <div className="mb-3">
          <label className="form-label">New Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter new password"
            className="form-control"
            required
          />
        </div>
        <div className="mb-3">
          <label className="form-label">Confirm New Password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter password"
            className="form-control"
            required
          />
        </div>
        <button type="submit" className="btn btn-primary w-100 btn-lg">
          Reset Password
        </button>
        {message && <p className="mt-3">{message}</p>}
      </form>
     </div>
    </div>
  );
};

export default ResetPassword;