import React, { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import API_BASE_URL from "../api.js";
import LogoFull from "../upload/logo-full.png";
import "./LoginStyles.css";
import ThemeToggle from "./ThemeToggle";
import { notify } from "../utils/dialogs";

const ResetPassword = () => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [key, setKey] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const navigate = useNavigate();

  const handleVerifyKey = async () => {
    try {
      await axios.post(`${API_BASE_URL}/api/auth/verify-reset-key`, { key });
      setStep(2);
    } catch (err) {
      notify(err.response?.data?.message || "Invalid or expired key");
    }
  };

  const handleResetPassword = async () => {
    try {
      await axios.post(`${API_BASE_URL}/api/auth/reset-password`, { email, key, newPassword });
      notify("Password reset successful!");
      navigate("/");
    } catch (err) {
      notify(err.response?.data?.message || "Password reset failed");
    }
  };

  return (
    <div className="auth-page">
      <ThemeToggle className="theme-toggle-floating" />
     <div className="auth-card">
      <img src={LogoFull} alt="Restora" className="auth-card-logo" />
      <h2 className="auth-card-title">Reset Password</h2>

      {step === 1 && (
        <>
          <label className="form-label">Reset Key (from Admin)</label>
          <input
            type="text"
            className="form-control mb-3"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
          <button className="btn btn-primary w-100 btn-lg" onClick={handleVerifyKey}>
            Verify Key
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <label className="form-label">Email</label>
          <input
            type="email"
            className="form-control mb-3"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          <label className="form-label">New Password</label>
          <input
            type="password"
            className="form-control mb-3"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
          />
          <button className="btn btn-primary w-100 btn-lg" onClick={handleResetPassword}>
            Reset Password
          </button>
        </>
      )}
     </div>
    </div>
  );
};

export default ResetPassword;
