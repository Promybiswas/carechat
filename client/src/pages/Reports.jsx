import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api.js";
import { formatDate } from "../format.js";

export default function Reports() {
  const { token } = useAuth();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/reports", { token })
      .then(setReports)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [token]);

  return (
    <div className="page">
      <header className="topbar">
        <Link to="/dashboard">← Dashboard</Link>
        <Link className="button" to="/reports/new">+ Add report</Link>
      </header>
      <h1>My reports</h1>

      {loading && <p className="muted">Loading...</p>}
      {error && <p className="error">{error}</p>}
      {!loading && !error && reports.length === 0 && (
        <p className="muted">No reports yet. Add your first one with test data.</p>
      )}

      <ul className="report-list">
        {reports.map((r) => {
          const flagged = r.results.filter((x) => x.status === "high" || x.status === "low").length;
          return (
            <li key={r._id}>
              <Link to={`/reports/${r._id}`} className="report-item">
                <strong>{r.title}</strong>
                <span className="muted">{formatDate(r.reportDate)} · {r.lab || "No lab"}</span>
                <span className={flagged ? "pill pill-high" : "pill pill-normal"}>
                  {flagged ? `${flagged} outside range` : "All in range"}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}