import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Dashboard() {
  const { user, logout } = useAuth();

  return (
    <div className="page">
      <header className="topbar">
        <strong>CareChat</strong>
        <button onClick={logout}>Sign out</button>
      </header>
      <h1>Hello, {user.name}</h1>
      <p className="muted">Signed in as {user.email}</p>
      <p><Link className="button" to="/reports">My reports</Link></p>
      <div className="note">
        Not medical advice. AI analysis, chat, and health metrics arrive in Phases 6–8.
      </div>
    </div>
  );
}