// src/components/AdminLogin.jsx
import React, { useState, useContext, useEffect } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { Link } from "react-router-dom";
import { AuthContext } from "../context/auth-context";
import "./LoginStyles.css";
import API_BASE_URL from "../api.js";
import LogoFull from "../upload/logo-full.png";
import LogoIcon from "../upload/logo-icon.png";
import ThemeToggle from "./ThemeToggle";
import { notify } from "../utils/dialogs";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const { login } = useContext(AuthContext);

  const [restaurantDetails, setRestaurantDetails] = useState({
    name: "Swetha Cafe & Restaurant",
    logo: ""
  });

  useEffect(() => {
    const fetchRestaurantSettings = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/auth/settings/restaurant`);
        if (res.data) {
          setRestaurantDetails({
            name: res.data.name || "Swetha Cafe & Restaurant",
            logo: res.data.logo || ""
          });
        }
      } catch (err) {
        console.error("Failed to fetch settings on login:", err);
      }
    };
    fetchRestaurantSettings();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE_URL}/api/auth/login`, { email: email.trim(), password });
      const data = res.data;

      const destinations = { admin: "/admin", cashier: "/cashier", kitchen: "/kitchen" };
      if (!Object.prototype.hasOwnProperty.call(destinations, data.role)) {
        notify("Unauthorized access");
        setLoading(false);
        return;
      }

      login(data);
      navigate(destinations[data.role], { replace: true });
    } catch (err) {
      notify("Login failed. Please check your credentials.");
      setLoading(false);
    }
  };

  return (
    <div className="login-container">
      <ThemeToggle className="theme-toggle-floating" />
      {/* Left panel: brand / background */}
      <div className="login-brand-panel">
        <div className="login-brand-overlay" />
        <div className="login-brand-content">
          <div className="login-brand-logo-card">
            <img src={restaurantDetails.logo || LogoFull} alt={restaurantDetails.name} />
          </div>
          <h1 className="login-brand-name">{restaurantDetails.name}</h1>
          <p className="login-brand-tagline">Manage orders, kitchen, staff and finance in one place.</p>
          <div className="login-brand-points">
            <span className="chip chip-light"><i className="bi bi-lightning-charge-fill"></i> Fast POS</span>
            <span className="chip chip-light"><i className="bi bi-egg-fried"></i> Live kitchen</span>
            <span className="chip chip-light"><i className="bi bi-graph-up-arrow"></i> Smart reports</span>
          </div>
        </div>
      </div>

      {/* Right panel: login card */}
      <div className="login-form-panel">
        <div className="login-card">
          <div className="login-header">
            <img src={LogoIcon} alt="" className="login-card-icon" />
            <span className="login-role-badge admin">Team Login</span>
            <h2 className="login-title">Sign In</h2>
          </div>

          <p className="login-intro">One sign-in for admin, cashier, and kitchen teams.</p>
          <div className="login-divider" />

          <form onSubmit={handleLogin} className="login-form">
            <div className="mb-3">
              <label htmlFor="email" className="form-label">Email Address</label>
              <input
                type="email"
                className="form-control"
                id="email"
                autoComplete="username"
                placeholder="you@restaurant.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <div className="mb-3">
              <label htmlFor="password" className="form-label">Password</label>
              <input
                type="password"
                className="form-control"
                id="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>
            <button type="submit" className="login-submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                  Signing in...
                </>
              ) : "Sign In"}
            </button>
          </form>

          <div className="login-footer">
            <Link to="/forgot-password" className="login-footer-link">Forgot your password?</Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
