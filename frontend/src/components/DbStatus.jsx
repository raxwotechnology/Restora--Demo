import React, { useEffect, useState } from "react";
import axios from "axios";
import API_BASE_URL from "../api.js";
import PageHero from "./PageHero";
import { FaDatabase } from "react-icons/fa";
import { notify } from "../utils/dialogs";
import PageSkeleton from "./Skeleton";

const MAX_STORAGE_MB = 512; // Atlas free-tiers

const DatabaseUsage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDbStats = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await axios.get(
          `${API_BASE_URL}/api/auth/admin/db-stats`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        setStats(res.data);
      } catch (err) {
        console.error("Failed to load DB stats:", err);
        notify("Failed to load database usage");
      } finally {
        setLoading(false);
      }
    };

    fetchDbStats();
  }, []);

  if (loading) return <PageSkeleton kpis={0} rows={5} cols={4} />;

  if (!stats) return <div><p className="text-muted">No stats available.</p></div>;

  const usedMB = Number(stats.database.totalStorageMB);
  const freeMB = (MAX_STORAGE_MB - usedMB).toFixed(2);
  const percentageUsed = ((usedMB / MAX_STORAGE_MB) * 100).toFixed(1);

  return (
    <div className="container py-4">

      {/* HEADER */}
      <PageHero icon={FaDatabase} title="Database Status" subtitle="MongoDB Atlas storage dashboard" />

      {/* TOP CARDS */}
      <div className="row g-4">

        {/* Card 1 */}
        <div className="col-md-6">
          <div
            className="premium-card surface-card p-4 h-100"
          >
            <h5 className="fw-bold">Database Overview
            </h5>
            <p className="text-muted mb-3">Real-time storage insights</p>

            <ul className="list-unstyled">
              <li className="mb-2">
                <strong>Database:</strong> {stats.database.name}
              </li>
              <li className="mb-2">
                <strong>Collections:</strong> {stats.database.collections}
              </li>
              <li className="mb-2">
                <strong>Data Size:</strong>{" "}
                <span className="badge badge-soft-primary">
                  {stats.database.totalEstimatedSizeMB} MB
                </span>
              </li>
              <li className="mb-2">
                <strong>Storage Used:</strong>{" "}
                <span className="badge badge-soft-danger">{usedMB} MB</span>
              </li>
              <li className="mb-2">
                <strong>Balance:</strong>{" "}
                <span className="badge badge-soft-success">{freeMB} MB</span>
              </li>
            </ul>

            {/* Progress Bar */}
            <div className="mt-4">
              <label className="fw-semibold text-muted">Storage Usage</label>
              <div className="progress premium-progress">
                <div
                  className="progress-bar progress-bar-striped progress-bar-animated"
                  role="progressbar"
                  style={{
                    width: `${percentageUsed}%`,
                  }}
                >
                  {percentageUsed}%
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 2 */}
        <div className="col-md-6">
          <div
            className="premium-card surface-card p-4 h-100"
          >
            <h5 className="fw-bold">Cluster Capacity</h5>
            <p className="text-muted mb-3">512MB Free-Tier Limit</p>

            <ul className="list-unstyled">
              <li className="mb-2">
                <strong>Total Capacity:</strong> 512 MB
              </li>
              <li className="mb-2">
                <strong>Used:</strong>{" "}
                <span className="badge badge-soft-warning">{usedMB} MB</span>
              </li>
              <li className="mb-2">
                <strong>Free:</strong>{" "}
                <span className="badge badge-soft-success">{freeMB} MB</span>
              </li>
            </ul>

            <div className="mt-3">
              <div className="d-flex justify-content-between">
                <small>0MB</small>
                <small>512MB</small>
              </div>
              <div className="progress premium-progress">
                <div
                  className="progress-bar"
                  style={{ width: `${percentageUsed}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* COLLECTION TABLE */}
      <div className="data-card mt-4">
        <div className="p-4 pb-2">
          <h4 className="fw-bold mb-3">Collection Breakdown</h4>
          <p className="text-muted">Sorted by storage size</p>

        </div>
        <div className="table-responsive">
          <table className="table table-hover align-middle">
            <thead>
              <tr>
                <th>Collection</th>
                <th>Documents</th>
                <th>Data (MB)</th>
                <th>Storage (MB)</th>
              </tr>
            </thead>
            <tbody>
              {stats.collections
                .sort((a, b) => b.storageSizeMB - a.storageSizeMB)
                .map((col, i) => (
                  <tr key={i}>
                    <td className="fw-semibold">{col.name}</td>
                    <td>{col.count}</td>
                    <td>
                      <span className="badge badge-soft-primary">{col.sizeMB}</span>
                    </td>
                    <td>
                      <span className="badge badge-soft-info">
                        {col.storageSizeMB}
                      </span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CUSTOM CSS */}
      <style>{`
        .premium-card:hover {
          transform: translateY(-5px);
          transition: 0.3s ease-in-out;
          box-shadow: var(--shadow-lg);
        }

        .premium-progress {
          height: 14px;
          border-radius: 10px;
          overflow: hidden;
        }
      `}</style>
    </div>
  );
};

export default DatabaseUsage;
