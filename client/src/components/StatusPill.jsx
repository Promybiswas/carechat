const labels = { low: "Low", normal: "Normal", high: "High", unknown: "No range" };

export default function StatusPill({ status }) {
  return <span className={`pill pill-${status}`}>{labels[status] || status}</span>;
}