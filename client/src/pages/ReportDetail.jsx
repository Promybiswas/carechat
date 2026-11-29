import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api.js";
import { formatDate } from "../format.js";
import StatusPill from "../components/StatusPill.jsx";

const rangeText = (r) => {
  const hasLow = typeof r.refLow === "number";
  const hasHigh = typeof r.refHigh === "number";
  if (hasLow && hasHigh) return `${r.refLow}–${r.refHigh}`;
  if (hasHigh) return `≤ ${r.refHigh}`;
  if (hasLow) return `≥ ${r.refLow}`;
  return "—";
};

export default function ReportDetail() {
  const { id } = useParams();
  const { token } = useAuth();
  const navigate = useNavigate();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api(`/reports/${id}`, { token })
      .then(setReport)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, token]);

  const handleDelete = async () => {
    if (!window.confirm("Delete this report? This can't be undone.")) return;
    try {
      await api(`/reports/${id}`, { method: "DELETE", token });
      navigate("/reports");
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <p className="page">Loading...</p>;
  if (error) return (
    <div className="page">
      <Link to="/reports">← My reports</Link>
      <p className="error">{error}</p>
    </div>
  );

  return (
    <div className="page">
      <header className="topbar">
        <Link to="/reports">← My reports</Link>
        <button className="danger" onClick={handleDelete}>Delete</button>
      </header>
      <h1>{report.title}</h1>
      <p className="muted">{formatDate(report.reportDate)} · {report.lab || "No lab"}</p>

      <div className="card">
        <table>
          <thead>
            <tr><th>Test</th><th>Result</th><th>Normal range</th><th>Status</th></tr>
          </thead>
          <tbody>
            {report.results.map((r, i) => (
              <tr key={i}>
                <td>{r.test}</td>
                <td>{r.value} {r.unit}</td>
                <td>{rangeText(r)}</td>
                <td><StatusPill status={r.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {report.notes && <p>{report.notes}</p>}
      <div className="note">Not medical advice. Ask your doctor about any result.</div>
    </div>
  );
}