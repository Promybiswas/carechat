import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { api } from "../api.js";

const emptyRow = { test: "", value: "", unit: "", refLow: "", refHigh: "" };
const toNumber = (v) => (v === "" ? undefined : Number(v));

export default function NewReport() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [reportDate, setReportDate] = useState("");
  const [lab, setLab] = useState("");
  const [notes, setNotes] = useState("");
  const [rows, setRows] = useState([{ ...emptyRow }]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const updateRow = (i, field, value) =>
    setRows(rows.map((row, idx) => (idx === i ? { ...row, [field]: value } : row)));
  const addRow = () => setRows([...rows, { ...emptyRow }]);
  const removeRow = (i) => setRows(rows.filter((_, idx) => idx !== i));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    const filled = rows.filter((r) => r.test.trim() !== "");
    if (filled.length === 0) return setError("Add at least one result.");
    if (filled.some((r) => r.value === "")) return setError("Each result needs a value.");

    const results = filled.map((r) => ({
      test: r.test.trim(),
      value: Number(r.value),
      unit: r.unit.trim(),
      refLow: toNumber(r.refLow),
      refHigh: toNumber(r.refHigh),
    }));

    setBusy(true);
    try {
      const created = await api("/reports", {
        method: "POST",
        token,
        body: { title, reportDate, lab, notes, results },
      });
      navigate(`/reports/${created._id}`);
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <Link to="/reports">← My reports</Link>
      <h1>Add a report</h1>
      <p className="muted">Use made-up test data, not real health records.</p>

      <form onSubmit={handleSubmit} className="card">
        <label>
          Report name
          <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Lipid Panel" required />
        </label>
        <label>
          Date
          <input type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} required />
        </label>
        <label>
          Lab (optional)
          <input value={lab} onChange={(e) => setLab(e.target.value)} placeholder="Sample Lab" />
        </label>

        <strong>Results</strong>
        {rows.map((row, i) => (
          <div className="result-row" key={i}>
            <input aria-label="Test" placeholder="Test (LDL)" value={row.test} onChange={(e) => updateRow(i, "test", e.target.value)} />
            <input aria-label="Value" placeholder="Value" type="number" step="any" value={row.value} onChange={(e) => updateRow(i, "value", e.target.value)} />
            <input aria-label="Unit" placeholder="Unit" value={row.unit} onChange={(e) => updateRow(i, "unit", e.target.value)} />
            <input aria-label="Normal low" placeholder="Low" type="number" step="any" value={row.refLow} onChange={(e) => updateRow(i, "refLow", e.target.value)} />
            <input aria-label="Normal high" placeholder="High" type="number" step="any" value={row.refHigh} onChange={(e) => updateRow(i, "refHigh", e.target.value)} />
            <button type="button" className="secondary small" onClick={() => removeRow(i)} disabled={rows.length === 1}>×</button>
          </div>
        ))}
        <button type="button" className="secondary small" onClick={addRow}>+ Add result</button>

        <label>
          Notes (optional)
          <input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>

        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={busy}>{busy ? "Saving..." : "Save report"}</button>
      </form>
    </div>
  );
}