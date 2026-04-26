import { useState } from "react";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import Dashboard from "./pages/Dashboard";
import Alerts from "./pages/Alerts";
import Devices from "./pages/Devices";
import useAuth from "./hooks/useAuth";
import "./App.css";

// ── Login page ──────────────────────────────────────────────
function LoginPage({ onLogin }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    // Simple hardcoded credentials — swap for real auth later
    if (username === "admin" && password === "nbsc2025") {
      onLogin(username);
    } else {
      setError("Invalid username or password.");
    }
  }

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="login-logo">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
            <polyline points="2,14 6,10 10,16 14,6 18,12 22,8" />
          </svg>
        </div>
        <h1 className="login-title">Seismo-Safe</h1>
        <p className="login-sub">Northern Bukidnon State College</p>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="field">
            <label className="field-label">Username</label>
            <input
              className="field-input"
              type="text"
              placeholder="admin"
              value={username}
              onChange={(e) => { setUsername(e.target.value); setError(""); }}
              autoComplete="username"
            />
          </div>
          <div className="field">
            <label className="field-label">Password</label>
            <input
              className="field-input"
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => { setPassword(e.target.value); setError(""); }}
              autoComplete="current-password"
            />
          </div>
          {error && <p className="login-error">{error}</p>}
          <button className="login-btn" type="submit">Log in</button>
        </form>
      </div>
    </div>
  );
}

// ── Page map ─────────────────────────────────────────────────
const PAGES = {
  dashboard: { label: "Dashboard", component: Dashboard },
  alerts:    { label: "Alerts",    component: Alerts    },
  devices:   { label: "Devices",   component: Devices   },
};

// ── App root ──────────────────────────────────────────────────
export default function App() {
  const { user, login, logout, activityLog } = useAuth();
  const [activePage, setActivePage] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  // Not logged in → show login screen
  if (!user) return <LoginPage onLogin={login} />;

  const PageComponent = PAGES[activePage]?.component ?? Dashboard;

  return (
    <div className="app-shell">
      <Sidebar
        open={sidebarOpen}
        activePage={activePage}
        onNavigate={setActivePage}
        onToggle={() => setSidebarOpen((o) => !o)}
        onLogout={logout}
        user={user}
        activityLog={activityLog}
        pages={PAGES}
      />
      <div className="app-main">
        <TopBar
          title={PAGES[activePage]?.label ?? "Dashboard"}
        />
        <div className="app-content">
          <PageComponent />
        </div>
      </div>
    </div>
  );
}