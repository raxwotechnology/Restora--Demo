// src/components/Signup.jsx
import React, { useState } from "react";
import axios from "axios";
import { useNavigate, useLocation } from "react-router-dom";
import { Link } from "react-router-dom";
import API_BASE_URL from "../api.js";
import LogoFull from "../upload/logo-full.png";
import "./LoginStyles.css";
import ThemeToggle from "./ThemeToggle";
import { notify } from "../utils/dialogs";

const Signup = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [key, setKey] = useState("");
  const [error, setError] = useState("");

  const navigate = useNavigate();
  const location = useLocation();
  const role = new URLSearchParams(location.search).get("role") || "cashier";

  const requiresKey = ["cashier", "kitchen"].includes(role);

  const handleSignup = async (e) => {
    e.preventDefault();

    // Validate fields
    if (!name || !email || !password || (requiresKey && !key)) {
      setError("All fields are required");
      return;
    }

    try {
      await axios.post(`${API_BASE_URL}/api/auth/signup`, {
        name,
        email,
        password,
        role,
        ...(requiresKey && { signupKey: key }), // only include if needed
      });

      notify(`${role.charAt(0).toUpperCase() + role.slice(1)} account created successfully!`);
      navigate(`/${role}-login`);
    } catch (err) {
      setError(err.response?.data?.error || "Signup failed. Try again.");
    }
  };

  return (
    <div className="auth-page">
      <ThemeToggle className="theme-toggle-floating" />
      <div className="auth-card">
        <img src={LogoFull} alt="Restora" className="auth-card-logo" />
        <h4 className="auth-card-title">Sign Up as {role.charAt(0).toUpperCase() + role.slice(1)}</h4>

        <form onSubmit={handleSignup}>
          <div className="mb-3">
            <label htmlFor="name" className="form-label">Full Name</label>
            <input
              type="text"
              className="form-control"
              id="name"
              placeholder="Enter full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div className="mb-3">
            <label htmlFor="email" className="form-label">Email address</label>
            <input
              type="email"
              className="form-control"
              id="email"
              placeholder="Enter email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="mb-3">
            <label htmlFor="password" className="form-label">Password</label>
            <input
              type="password"
              className="form-control"
              id="password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {/* Conditional Signup Key Field */}
          {requiresKey && (
            <div className="mb-3">
              <label htmlFor="key" className="form-label">Signup Key</label>
              <input
                type="text"
                className="form-control"
                id="key"
                placeholder="Enter signup key"
                value={key}
                onChange={(e) => setKey(e.target.value)}
                required
              />
            </div>
          )}

          {error && <div className="alert alert-danger">{error}</div>}

          <button type="submit" className="btn btn-primary w-100 btn-lg mb-3">
            Sign Up as {role.charAt(0).toUpperCase() + role.slice(1)}
          </button>
        </form>

        <hr />

        <p className="text-center mb-0">
          Already have an account?{" "}
          <Link to={`/${role}-login`} className="text-decoration-none">
            Login
          </Link>
        </p>
      </div>
    </div>
  );
};

export default Signup;