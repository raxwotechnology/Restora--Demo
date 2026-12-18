import React from "react";
import { Link } from "react-router-dom";
import LogoFull from "../upload/logo-full.png";
import "./LoginStyles.css";
import ThemeToggle from "./ThemeToggle";

const Unauthorized = () => {
  return (
    <div className="auth-page">
      <ThemeToggle className="theme-toggle-floating" />
      <div className="auth-card text-center">
        <img src={LogoFull} alt="Restora" className="auth-card-logo" />
        <div className="auth-status-icon"><i className="bi bi-shield-lock-fill"></i></div>
        <h2 className="auth-card-title">Unauthorized Access</h2>
        <p>You don't have permission to view this page.</p>
        <Link to="/" className="btn btn-primary btn-lg">
          Go Back Home
        </Link>
      </div>
    </div>
  );
};

export default Unauthorized;
