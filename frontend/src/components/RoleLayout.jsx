import React, { useState, useEffect, useRef } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { useAuth } from "./ProtectedRoute";
import useTokenCountdown from "../hooks/useTokenCountdown";
import {
  FaBars, FaSignOutAlt, FaTachometerAlt, FaUsers, FaKey, FaFileInvoice,
  FaChartBar, FaUserTie, FaCalendarCheck, FaTruck, FaMoneyBillWave,
  FaMoneyCheckAlt, FaUtensils, FaDollarSign, FaShoppingCart, FaHistory,
  FaBookOpen, FaClipboardList, FaPercentage, FaTruckLoading,
  FaFirstOrder, FaMotorcycle, FaUserClock, FaCashRegister, FaBookReader,
  FaCoins, FaWallet, FaPrint, FaUserTag, FaDatabase, FaChevronDown, FaChevronRight, FaMapMarkerAlt, FaSms
} from "react-icons/fa";
import "./Sidebar.css";
import "../styles/GlobalDesignSystem.css";
import NotificationCenter from "./NotificationCenter";
import ThemeToggle from "./ThemeToggle";
import useRefreshStatus from "../hooks/useRefreshStatus";
import { FaRedo } from "react-icons/fa";
import axios from "axios";
import API_BASE_URL from "../api.js";
import LogoFull from "../upload/logo-full.png";
import LogoIcon from "../upload/logo-icon.png";
import Breadcrumbs from "./Breadcrumbs";

const RoleLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userDropdown, setUserDropdown] = useState(false);
  const { user, logout } = useAuth();
  const countdown = useTokenCountdown();
  const location = useLocation();
  const dropdownRef = useRef();
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  const [isHovered, setIsHovered] = useState(false);
  const { refreshed, markAsRefreshed } = useRefreshStatus();
  const [openGroups, setOpenGroups] = useState({});

  const [restaurantName, setRestaurantName] = useState("Swetha Cafe & Restaurant");
  const [branches, setBranches] = useState([]);
  const [activeBranch, setActiveBranch] = useState(localStorage.getItem('activeBranchId') || '');
  useEffect(() => {
    if (!user || !['admin', 'cashier'].includes(user.role)) return;
    axios.get(`${API_BASE_URL}/api/branches`, { headers: { Authorization: `Bearer ${localStorage.getItem('token')}` } }).then(({ data }) => setBranches(data.filter(branch => branch.active))).catch(() => {});
    const sync = () => setActiveBranch(localStorage.getItem('activeBranchId') || '');
    window.addEventListener('activeBranchChanged', sync);
    return () => window.removeEventListener('activeBranchChanged', sync);
  }, [user?.role]);

  const handleHardRefresh = async () => {
    await markAsRefreshed();
    window.location.reload();
  };

  const fetchRestaurantDetails = async (forceRefresh = false) => {
    const CACHE_KEY    = "cached_restaurant_settings";
    const CACHE_TS_KEY = "cached_restaurant_settings_at";
    const TTL = 30 * 60 * 1000; // 30 minutes

    // Serve from cache if fresh and not a forced refresh
    if (!forceRefresh) {
      try {
        const cachedAt = localStorage.getItem(CACHE_TS_KEY);
        const cached   = localStorage.getItem(CACHE_KEY);
        if (cachedAt && cached && Date.now() - parseInt(cachedAt) < TTL) {
          const data = JSON.parse(cached);
          setRestaurantName(data.name || "Swetha Cafe & Restaurant");
          return;
        }
      } catch {}
    }

    try {
      const res = await axios.get(`${API_BASE_URL}/api/auth/settings/restaurant`);
      if (res.data) {
        setRestaurantName(res.data.name || "Swetha Cafe & Restaurant");
        // Save to cache
        try {
          localStorage.setItem(CACHE_KEY,    JSON.stringify(res.data));
          localStorage.setItem(CACHE_TS_KEY, Date.now().toString());
        } catch {}
      }
    } catch (err) {
      console.error("Failed to load restaurant settings in sidebar:", err);
    }
  };

  useEffect(() => {
    fetchRestaurantDetails();
    // Force-refresh when admin saves settings
    const onUpdate = () => fetchRestaurantDetails(true);
    window.addEventListener("restaurantSettingsUpdated", onUpdate);
    return () => {
      window.removeEventListener("restaurantSettingsUpdated", onUpdate);
    };
  }, []);

  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setUserDropdown(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isSidebarExpanded = sidebarOpen || (isHovered && !isMobile);

  const createMenuItem = (to, label, Icon) => {
    const isActive = location.pathname === to;
    return (
      <li title={!isSidebarExpanded ? label : ""} key={to}>
        <Link
          to={to}
          className={`menu-link ${isActive ? "active" : ""}`}
          onClick={() => isMobile && setSidebarOpen(false)}
        >
          <Icon className="menu-icon" />
          {isSidebarExpanded && <span className="menu-label">{label}</span>}
        </Link>
      </li>
    );
  };

  const toggleGroup = (groupKey) => {
    setOpenGroups(prev => ({ ...prev, [groupKey]: !prev[groupKey] }));
  };

  const createGroup = (groupKey, label, Icon, items) => {
    // Check if any item in this group is active
    const isGroupActive = items.some(([to]) => location.pathname === to);
    const isOpen = openGroups[groupKey] ?? isGroupActive;

    if (!isSidebarExpanded) {
      // In collapsed mode, show all items flat (no group headers)
      return items.map(([to, itemLabel, ItemIcon]) => createMenuItem(to, itemLabel, ItemIcon));
    }

    return (
      <li key={groupKey} className="menu-group">
        <button
          className={`menu-group-header ${isGroupActive ? "active" : ""}`}
          onClick={() => toggleGroup(groupKey)}
        >
          <Icon className="menu-icon" />
          <span className="menu-label">{label}</span>
          <span className="group-chevron">
            {isOpen ? <FaChevronDown size={10} /> : <FaChevronRight size={10} />}
          </span>
        </button>
        {isOpen && (
          <ul className="menu-sub">
            {items.map(([to, itemLabel, ItemIcon]) => createMenuItem(to, itemLabel, ItemIcon))}
          </ul>
        )}
      </li>
    );
  };

  const renderSidebarMenu = () => {
    switch (user?.role) {
      case "admin":
        return (
          <>
            {createMenuItem("/admin", "Dashboard", FaTachometerAlt)}
            {createMenuItem("/cashier/today", "Daily Report", FaBookOpen)}
            {createMenuItem("/admin/branches", "Branches", FaMapMarkerAlt)}

            {createGroup("orders", "Orders", FaShoppingCart, [
              ["/cashier", "Order Management", FaCashRegister],
              ["/kitchen", "Live Orders", FaShoppingCart],
              ["/cashier/orders", "Order History", FaHistory],
              ["/cashier/takeaway-orders", "Takeaway Orders", FaFirstOrder],
              ["/cashier-summery", "Cashier Summary", FaBookReader],
            ])}

            {createGroup("menu", "Menu & Kitchen", FaUtensils, [
              ["/kitchen/menu", "Manage Menu", FaClipboardList],
              ["/admin/stock", "Stock Management", FaTruckLoading],
            ])}

            {createGroup("people", "People", FaUserTie, [
              ["/admin/users", "User Management", FaUsers],
              ["/admin/customers", "Customers", FaUserTag],
              ["/admin/employees", "Employees", FaUserTie],
              ["/cashier/driver-register", "Driver Register", FaMotorcycle],
            ])}

            {createGroup("attendance", "Attendance", FaCalendarCheck, [
              ["/kitchen/attendance/add", "Live Attendance", FaUserClock],
              ["/admin/attendance", "Attendance History", FaCalendarCheck],
            ])}

            {createGroup("finance", "Finance", FaMoneyBillWave, [
              ["/admin/bank", "Bank Accounts", FaWallet],
              ["/admin/transactions", "Transactions", FaMoneyCheckAlt],
              ["/cashier/other-income", "Other Incomes", FaCoins],
              ["/cashier/other-expences", "Other Expenses", FaWallet],
              ["/admin/expenses", "Supplier Expenses", FaMoneyBillWave],
              ["/admin/bills", "Restaurant Bills", FaFileInvoice],
              ["/admin/salaries", "Salary Payments", FaMoneyCheckAlt],
            ])}

            {createGroup("suppliers", "Suppliers", FaTruck, [
              ["/admin/suppliers", "Suppliers Register", FaTruck],
            ])}

            {createGroup("reports", "Reports", FaChartBar, [
              ["/admin/report", "Daily & Range Report", FaChartBar],
              ["/admin/business-prediction", "Business Prediction", FaChartBar],
              ["/admin/social-analytics", "Social Analytics", FaChartBar],
              ["/admin/website-performance", "Website Performance", FaTachometerAlt],
            ])}

            {createGroup("settings", "Settings", FaKey, [
              ["/admin/service-charge", "Service Charge", FaPercentage],
              ["/admin/delivery-charges", "Delivery Charge", FaTruckLoading],
              ["/printer-settings", "Printer Settings", FaPrint],
              ["/admin/signup-key", "Signup Key", FaKey],
              ["/admin/restaurant-settings", "Restaurant Settings", FaUtensils],
              ["/admin/bill-customization", "Bill Customization", FaFileInvoice],
              ["/admin/currency", "Currency", FaDollarSign],
              ["/admin/sms", "Customer SMS", FaSms],
              ["/admin/db-Status", "Database Status", FaDatabase],
              ["/admin/refresh-update", "Update Refresh", FaRedo],
            ])}
          </>
        );
      case "cashier":
        return (
          <>
            {createMenuItem("/cashier", "Order Management", FaCashRegister)}
            {createMenuItem("/kitchen", "Live Orders", FaShoppingCart)}
            {createMenuItem("/cashier/orders", "Order History", FaHistory)}
            {createMenuItem("/cashier/takeaway-orders", "Takeaway Orders", FaFirstOrder)}
            {createMenuItem("/cashier/today", "Daily Report", FaBookOpen)}
            {createMenuItem("/cashier-summery", "Cashier Summary", FaBookReader)}

            {createGroup("finance", "Finance", FaMoneyBillWave, [
              ["/cashier/other-income", "Other Incomes", FaCoins],
              ["/cashier/other-expences", "Other Expenses", FaWallet],
            ])}

            {createMenuItem("/kitchen/menu", "Manage Menu", FaClipboardList)}
            {createMenuItem("/cashier/driver-register", "Driver Register", FaMotorcycle)}
            {createMenuItem("/kitchen/kitchen-requestsForm", "Admin Requests", FaUtensils)}
            {createMenuItem("/kitchen/attendance/add", "Live Attendance", FaUserClock)}
            {createMenuItem("/printer-settings", "Printer Settings", FaPrint)}
          </>
        );
      case "kitchen":
        return (
          <>
            {createMenuItem("/kitchen", "Live Orders", FaShoppingCart)}
            {createMenuItem("/kitchen/history", "Order History", FaHistory)}
            {createMenuItem("/kitchen/menu", "Manage Menu", FaClipboardList)}
            {createMenuItem("/kitchen/kitchen-requestsForm", "Admin Requests", FaUtensils)}
            {createMenuItem("/kitchen/attendance/add", "Attendance", FaUserClock)}
          </>
        );
      default:
        return null;
    }
  };

  const ROUTE_LABELS = {
    "/admin/stock": "Stock Management",
    "/admin/bank": "Bank Accounts", "/admin/transactions": "Transactions",
    "/admin": "Dashboard", "/admin/users": "Users", "/admin/employees": "Employees",
    "/admin/customers": "Customers", "/admin/attendance": "Attendance",
    "/admin/suppliers": "Suppliers", "/admin/expenses": "Expenses", "/admin/salaries": "Salaries",
    "/admin/bills": "Bills", "/admin/report": "Daily & Range Report", "/admin/currency": "Currency",
    "/admin/branches": "Branches", "/admin/social-analytics": "Social Analytics", "/admin/website-performance": "Website Performance", "/admin/business-prediction": "Business Prediction", "/admin/sms": "Customer SMS",
    "/admin/bill-customization": "Bill Customization", "/admin/restaurant-settings": "Restaurant Settings", "/admin/service-charge": "Service Charge",
    "/admin/delivery-charges": "Delivery Charges", "/admin/db-Status": "Database Status",
    "/admin/signup-key": "Signup Key", "/cashier": "Order Management", "/cashier/orders": "Order History",
    "/cashier/today": "Daily Report", "/cashier/takeaway-orders": "Takeaway Orders",
    "/cashier/driver-register": "Drivers", "/cashier/other-income": "Other Income",
    "/cashier/other-expences": "Other Expenses", "/cashier-summery": "Cashier Summary",
    "/kitchen": "Live Orders", "/kitchen/history": "Order History", "/kitchen/menu": "Menu",
    "/cashier/menu": "Menu", "/admin/menu": "Menu", "/kitchen/kitchen-requestsForm": "Admin Requests",
    "/kitchen/attendance/add": "Attendance", "/printer-settings": "Printer Settings",
  };
  const pageLabel = ROUTE_LABELS[location.pathname] || "Workspace";
  const roleLabel = { admin: "Admin", cashier: "Cashier", kitchen: "Kitchen" }[user?.role] || "Staff";
  const displayName = user?.name || user?.username || user?.email || roleLabel;
  const initial = String(displayName).trim().charAt(0).toUpperCase() || "U";

  const getSidebarClass = () => {
    const isOpen = sidebarOpen || (isHovered && !isMobile);
    return isOpen ? "open" : "collapsed";
  };

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
    if (!sidebarOpen) setIsHovered(false);
  };

  return (
    <div className="layout d-flex">
      {/* Mobile overlay backdrop */}
      {isMobile && sidebarOpen && (
        <div className="sidebar-overlay" onClick={() => setSidebarOpen(false)} />
      )}
      {!isMobile || sidebarOpen ? (
        <aside
          className={`sidebar ${getSidebarClass()}`}
          onMouseEnter={() => !isMobile && !sidebarOpen && setIsHovered(true)}
          onMouseLeave={() => !isMobile && !sidebarOpen && setIsHovered(false)}
        >
          <div className="sidebar-header">
            <img
              src={isSidebarExpanded ? LogoFull : LogoIcon}
              alt="Restora"
              className={`sidebar-brand-logo ${isSidebarExpanded ? "" : "icon-only"}`}
            />
          </div>
          <ul className="sidebar-menu">{renderSidebarMenu()}</ul>
        </aside>
      ) : null}

      <div className="main-content flex-grow-1">
        <header className="top-navbar">
          <div className="navbar-left">
            <button className="btn-toggle" onClick={toggleSidebar}>
              <FaBars />
            </button>
            <img src={LogoIcon} alt="" className="navbar-brand-icon" />
            <span className="restaurant-chip" title="Restaurant">{restaurantName}</span>
            {branches.length > 1 && <select className="form-select form-select-sm branch-selector" aria-label="Active branch for new orders" value={activeBranch} onChange={e => { setActiveBranch(e.target.value); if (e.target.value) localStorage.setItem('activeBranchId', e.target.value); else localStorage.removeItem('activeBranchId'); window.dispatchEvent(new Event('activeBranchChanged')); }}><option value="">Main Branch</option>{branches.filter(branch => !branch.isMain).map(branch => <option key={branch._id} value={branch._id}>{branch.name}</option>)}</select>}
          </div>
          <div className="navbar-right" ref={dropdownRef}>
            <span className="context-chip">{roleLabel} • {pageLabel}</span>
            <span className="session-timer">⏳ {countdown}</span>
            <NotificationCenter />
            <button className="btn-toggle refresh-btn" onClick={handleHardRefresh} title="Hard refresh page">
              <FaRedo />
              {!refreshed && <span className="refresh-dot">1</span>}
            </button>
            <ThemeToggle />
            <div className="user-dropdown">
              <div
                className="user-toggle"
                onClick={() => setUserDropdown(!userDropdown)}
              >
                <span className="user-avatar">{initial}</span>
                <span className="user-meta">
                  <span className="user-name">{displayName}</span>
                  <span className="user-role">{roleLabel}</span>
                </span>
                <FaChevronDown size={10} className="user-caret" />
              </div>
              {userDropdown && (
                <div className="dropdown-menu show">
                  <button className="dropdown-item" onClick={logout}>
                    <FaSignOutAlt /> Logout
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="page-content">
          <Breadcrumbs role={user?.role} />
          <div key={location.pathname} className="page-enter">
            <Outlet />
            {Number(localStorage.getItem("currencyExchangeRate") || 1) !== 1 && <p className="small text-muted mt-4"><a href="https://www.exchangerate-api.com" target="_blank" rel="noreferrer">Rates by ExchangeRate-API</a></p>}
          </div>
        </main>
      </div>
    </div>
  );
};

export default RoleLayout;
