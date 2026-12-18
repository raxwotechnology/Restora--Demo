import React, { useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { toast } from "react-toastify";
import "./AdminEmployees.css";
import API_BASE_URL from "../api.js";
import PageHero from "./PageHero";
import { FaUserTie as HeroIcon } from "react-icons/fa";
import { notify } from "../utils/dialogs";
import { confirmDialog } from "../utils/dialogs";
import EmptyState from "./EmptyState";
import { FaUserTie as EmptyFaUserTie } from "react-icons/fa";

const AdminEmployees = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load all employees
  useEffect(() => {
    const fetchEmployees = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(`${API_BASE_URL}/api/auth/employees`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setEmployees(res.data);
        setLoading(false);
      } catch (err) {
        console.error("Failed to load employees:", err.message);
        notify("Failed to load employees");
        setLoading(false);
      }
    };

    fetchEmployees();
  }, []);

  // Export to Excel
  const exportToExcel = () => {
    import("xlsx").then((XLSX) => {
      const worksheetData = employees.map((emp) => ({
        ID: emp.id,
        Name: emp.name,
        NIC: emp.nic,
        Phone: emp.phone,
        Role: emp.role,
        "Basic Salary": emp.basicSalary,
        "Working Hours": emp.workingHours,
        "OT Rate": emp.otHourRate || "N/A",
        "Bank Account": emp.bankAccountNo || "N/A"
      }));

      const ws = XLSX.utils.json_to_sheet(worksheetData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Employees");
      XLSX.writeFile(wb, "rms_employees.xlsx");
    });
  };

  // Export to PDF
  const exportToPDF = () => {
    const input = document.getElementById("employee-table");

    if (!input) {
      notify("Could not find table to export.");
      return;
    }

    html2canvas(input).then((canvas) => {
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "pt", "a4");
      const width = pdf.internal.pageSize.getWidth();
      const height = (canvas.height * width) / canvas.width;

      pdf.addImage(imgData, "PNG", 0, 0, width, height);
      pdf.save("rms_employees.pdf");
    });
  };

  const handleDelete = async (id) => {
    if (!await confirmDialog({ title: "Delete record", message: "Are you sure you want to delete this employee?", confirmText: "Delete" })) return;

    axios
      .delete(`${API_BASE_URL}/api/auth/employee/${id}`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      .then(() => {
        setEmployees(employees.filter((emp) => emp._id !== id));
        toast.success("Employee deleted successfully");
      })
      .catch((err) => {
        toast.error("Failed to delete employee");
        console.error("Delete failed:", err.message);
      });
  };

  const symbol = localStorage.getItem("currencySymbol") || "$";

  return (
    <div className="container py-4 mobile-scroll-container">
      <PageHero icon={HeroIcon} title="Manage Employees" />

      {/* Actions */}
      <div className="mb-4 d-flex flex-column flex-md-row justify-content-between align-items-start align-items-md-center gap-3">
        {/* Left side: Add New Employee */}
        <div>
          <Link to="/admin/employee/new" className="btn btn-success btn-shadow-sm">
            + Add New Employee
          </Link>
        </div>

        {/* Right side: Export buttons */}
        <div className="d-flex gap-2">
          <button className="btn btn-outline-secondary" onClick={exportToExcel}>
            📊 Export to Excel
          </button>
          <button className="btn btn-outline-secondary" onClick={exportToPDF}>
            🧾 Export to PDF
          </button>
        </div>
      </div>

      {/* Employee Table */}
      {loading && <p className="text-info">Loading employees...</p>}
      {!loading && employees.length === 0 && (
        <EmptyState icon={EmptyFaUserTie} title="No employees yet" text="Add your first team member to get started." actionLabel="Add employee" actionTo="/admin/employee/new" />
      )}

      <div className="table-responsive data-card">
        <table className="table table-hover align-middle mb-0">
          <thead className="table-primary">
            <tr>
              <th>ID</th>
              <th>Name</th>
              <th>NIC</th>
              <th>Phone</th>
              <th>Role</th>
              <th>Basic Salary</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {employees.map((emp, idx) => (
              <tr key={idx}>
                <td>{emp.id}</td>
                <td className="fw-semibold">{emp.name}</td>
                <td>{emp.nic}</td>
                <td>{emp.phone}</td>
                <td>
                  <span className="badge bg-secondary">{emp.role}</span>
                </td>
                <td>{symbol}{emp.basicSalary.toFixed(2)}</td>
                <td>
                  <div className="d-flex gap-2">
                    <Link
                      to={`/admin/employee/edit/${emp._id}`}
                      className="btn btn-sm btn-outline-primary"
                    >
                      ✏️ Edit
                    </Link>
                    <button
                      className="btn btn-sm btn-outline-danger"
                      onClick={() => handleDelete(emp._id)}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

    </div>

  );
};

export default AdminEmployees;