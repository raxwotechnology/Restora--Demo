import React from "react";
import { Link, useLocation } from "react-router-dom";
import { FaHome, FaChevronRight } from "react-icons/fa";

// path -> [group, page]; group is optional context shown before the page name
const CRUMBS = {
  "/admin/stock": ["Inventory", "Stock Management"],
  "/admin/bank": ["Finance", "Bank Accounts"],
  "/admin/transactions": ["Finance", "Transactions"],
  "/admin": [null, "Dashboard"],
  "/cashier/today": [null, "Daily Report"],
  "/cashier": ["Orders", "Order Management"],
  "/kitchen": ["Orders", "Live Orders"],
  "/cashier/orders": ["Orders", "Order History"],
  "/cashier/takeaway-orders": ["Orders", "Takeaway Orders"],
  "/cashier-summery": ["Orders", "Cashier Summary"],
  "/kitchen/history": ["Orders", "Order History"],
  "/kitchen/menu": ["Menu & Kitchen", "Manage Menu"],
  "/cashier/menu": ["Menu & Kitchen", "Manage Menu"],
  "/admin/menu": ["Menu & Kitchen", "Manage Menu"],
  "/kitchen/kitchen-requestsForm": ["Menu & Kitchen", "Admin Requests"],
  "/admin/kitchen-requests": ["Menu & Kitchen", "Kitchen Requests"],
  "/admin/users": ["People", "User Management"],
  "/admin/customers": ["People", "Customers"],
  "/admin/employees": ["People", "Employees"],
  "/admin/employee/new": ["People", "Register Employee"],
  "/cashier/driver-register": ["People", "Driver Register"],
  "/kitchen/attendance/add": ["Attendance", "Live Attendance"],
  "/cashier/attendance/add": ["Attendance", "Live Attendance"],
  "/admin/attendance/add": ["Attendance", "Live Attendance"],
  "/admin/attendance": ["Attendance", "Attendance History"],
  "/cashier/other-income": ["Finance", "Other Incomes"],
  "/cashier/other-expences": ["Finance", "Other Expenses"],
  "/admin/expenses": ["Finance", "Supplier Expenses"],
  "/admin/bills": ["Finance", "Restaurant Bills"],
  "/admin/salaries": ["Finance", "Salary Payments"],
  "/admin/suppliers": ["Suppliers", "Suppliers Register"],
  "/admin/report": ["Reports", "Daily & Range Report"],
  "/admin/service-charge": ["Settings", "Service Charge"],
  "/admin/delivery-charges": ["Settings", "Delivery Charge"],
  "/admin/delivery-charge": ["Settings", "Delivery Charge"],
  "/printer-settings": ["Settings", "Printer Settings"],
  "/admin/signup-key": ["Settings", "Signup Key"],
  "/admin/bill-customization": ["Settings", "Bill Customization"],
  "/admin/restaurant-settings": ["Settings", "Restaurant Settings"],
  "/admin/currency": ["Settings", "Currency"],
  "/admin/db-Status": ["Settings", "Database Status"],
  "/admin/refresh-update": ["Settings", "Update Refresh"],
};

const Breadcrumbs = ({ role }) => {
  const { pathname } = useLocation();
  const key = Object.keys(CRUMBS).find((k) => k.toLowerCase() === pathname.toLowerCase())
    || (pathname.startsWith("/admin/employee/edit") ? "/admin/employee/new" : null);
  const [group, page] = key ? (pathname.startsWith("/admin/employee/edit") ? ["People", "Edit Employee"] : CRUMBS[key]) : [null, null];
  if (!page) return null;
  const home = `/${role || "admin"}`;

  return (
    <nav className="crumbs" aria-label="Breadcrumb">
      <Link to={home} className="crumb-home" aria-label="Home"><FaHome /></Link>
      {group && (<><FaChevronRight className="crumb-sep" /><span className="crumb-group">{group}</span></>)}
      <FaChevronRight className="crumb-sep" />
      <span className="crumb-current" aria-current="page">{page}</span>
    </nav>
  );
};

export default Breadcrumbs;
