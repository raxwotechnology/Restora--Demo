import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import API_BASE_URL from "../api.js";
import LogoFull from "../upload/logo-full.png";
import "./Home.css";
import ThemeToggle from "./ThemeToggle";

const roles = [
  { to: "/admin-login", icon: "bi-shield-check", title: "Admin", text: "Manage staff, finance, reports and settings.", cls: "role-admin" },
  { to: "/cashier-login", icon: "bi-cash-coin", title: "Cashier", text: "Take orders, print bills and track daily sales.", cls: "role-cashier" },
  { to: "/kitchen-login", icon: "bi-egg-fried", title: "Kitchen", text: "See live orders and update their status.", cls: "role-kitchen" },
];

const features = [
  { icon: "bi-lightning-charge", title: "Fast POS", text: "Quick order entry and billing" },
  { icon: "bi-fire", title: "Live Kitchen", text: "Orders reach the kitchen instantly" },
  { icon: "bi-people", title: "Staff & Payroll", text: "Attendance, salaries and roles" },
  { icon: "bi-graph-up-arrow", title: "Smart Reports", text: "Daily and monthly insights" },
];

const Home = () => {
  const [restaurantName, setRestaurantName] = useState("Swetha Cafe & Restaurant");

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const res = await axios.get(`${API_BASE_URL}/api/auth/settings/restaurant`);
        if (res.data?.name) setRestaurantName(res.data.name);
      } catch (err) {
        console.error("Failed to load settings on Home page:", err);
      }
    };
    fetchSettings();
  }, []);

  return (
    <div className="home-page">
      <header className="home-topbar">
        <div className="home-topbar-inner">
          <img src={LogoFull} alt="Restora" className="home-logo" />
          <nav className="home-nav">
            <Link to="/admin-login" className="btn btn-outline-primary btn-sm">Admin</Link>
            <Link to="/cashier-login" className="btn btn-outline-primary btn-sm">Cashier</Link>
            <Link to="/kitchen-login" className="btn btn-primary btn-sm">Kitchen</Link>
            <ThemeToggle />
          </nav>
        </div>
      </header>

      <main className="home-main">
        <section className="page-hero home-hero">
          <span className="chip chip-light"><i className="bi bi-stars"></i> Restaurant Management Suite</span>
          <p className="home-welcome">Welcome to</p>
          <h1>{restaurantName}</h1>
          <p className="home-hero-text">
            One smart system for orders, kitchen, staff and finance. Sign in with your role to get started.
          </p>
          <div className="home-hero-actions">
            <Link to="/cashier-login" className="btn btn-light btn-lg home-cta">
              Start Taking Orders <i className="bi bi-arrow-right"></i>
            </Link>
            <Link to="/admin-login" className="btn btn-lg home-cta-ghost">Admin Portal</Link>
          </div>
        </section>

        <section className="home-features">
          {features.map((f) => (
            <div className="home-feature" key={f.title}>
              <span className="icon-tile"><i className={`bi ${f.icon}`}></i></span>
              <div>
                <div className="home-feature-title">{f.title}</div>
                <div className="home-feature-text">{f.text}</div>
              </div>
            </div>
          ))}
        </section>

        <section className="home-roles-card">
          <div className="home-section-head">
            <h2>Select your role</h2>
            <p>Choose how you want to sign in.</p>
          </div>
          <div className="home-roles">
            {roles.map((r) => (
              <Link to={r.to} key={r.to} className={`home-role ${r.cls}`}>
                <span className="home-role-icon"><i className={`bi ${r.icon}`}></i></span>
                <span className="home-role-title">{r.title} Login</span>
                <span className="home-role-text">{r.text}</span>
                <span className="home-role-go">Sign in <i className="bi bi-arrow-right"></i></span>
              </Link>
            ))}
          </div>

          <div className="home-signup">
            <span>New user? Register as</span>
            <Link to="/signup?role=cashier" className="filter-pill">Cashier</Link>
            <Link to="/signup?role=kitchen" className="filter-pill">Kitchen Staff</Link>
          </div>
        </section>
      </main>

      <footer className="home-footer">
        &copy; {new Date().getFullYear()} Restora &middot; Restaurant Management Suite
      </footer>
    </div>
  );
};

export default Home;
