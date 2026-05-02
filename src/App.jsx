import { useState } from "react";
import Sidebar from "./components/Sidebar";
import TopBar from "./components/TopBar";
import Dashboard from "./pages/Dashboard";
import Alerts from "./pages/Alerts";
import Devices from "./pages/Devices";
import ActivityLog from "./pages/ActivityLog";
import useAuth from "./hooks/useAuth";
import "./index.css";

// ── Login page ──────────────────────────────────────────────
function LoginPage({ onLogin }) {
  const [adminId, setAdminId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  function handleSubmit(e) {
    e.preventDefault();
    if (!adminId || !password) {
      setError("Please enter your Admin ID and password.");
      return;
    }
    if (adminId === "admin" && password === "nbsc2025") {
      onLogin(adminId);
    } else {
      setError("Invalid Admin ID or password.");
    }
  }

  return (
    <div className="login-shell">
      <div className="login-heading">
        <p className="login-school">Northern Bukidnon State College</p>
        <h1 className="login-system">Seismo-Safe</h1>
      </div>

      <div className="login-card">
        <div className="login-shield">
          <img
            src="/logo.png"
            alt="Seismo-Safe Logo"
            style={{ width: "100px", height: "50px", objectFit: "contain", mixBlendMode: "multiply" }}
          />
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <div className="field">
            <label className="field-label">Admin ID</label>
            <input
              className="field-input"
              type="text"
              placeholder="Enter your Admin ID"
              value={adminId}
              onChange={(e) => { setAdminId(e.target.value); setError(""); }}
              autoComplete="username"
            />
          </div>

          <div className="field">
            <label className="field-label">Password</label>
            <div className="pw-wrap">
              <input
                className="field-input"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                autoComplete="current-password"
              />
              <button
                type="button"
                className="pw-toggle"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                    <path d="M1 12S5 5 12 5s11 7 11 7-4 7-11 7S1 12 1 12z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {error && <p className="login-error">{error}</p>}
          <button className="login-btn" type="submit">Login</button>
        </form>
      </div>
    </div>
  );
}

// ── Page map ──────────────────────────────────────────────────
const PAGES = {
  dashboard:   { label: "Dashboard",    component: Dashboard   },
  alerts:      { label: "Alerts",       component: Alerts      },
  devices:     { label: "Device",      component: Devices     },
  activitylog: { label: "Activity Log", component: ActivityLog },
};

// ── App root ──────────────────────────────────────────────────
export default function App() {
  const { user, login, logout, activityLog } = useAuth();
  const [activePage,  setActivePage]  = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  if (!user) return <LoginPage onLogin={login} />;

  const PageComponent = PAGES[activePage]?.component ?? Dashboard;

  function handleNavigate(page) {
    setActivePage(page);
    if (window.innerWidth < 768) setSidebarOpen(false);
  }

  return (
    <div className="app-shell">
      <Sidebar
        open={sidebarOpen}
        activePage={activePage}
        onNavigate={handleNavigate}
        onToggle={() => setSidebarOpen((o) => !o)}
        onLogout={logout}
        user={user}
        activityLog={activityLog}
      />
      <div className="app-main">
        <TopBar
          title={PAGES[activePage]?.label ?? "Dashboard"}
          onToggleSidebar={() => setSidebarOpen((o) => !o)}
        />
        <div className="app-content">
          <PageComponent activityLog={activityLog} />
        </div>
      </div>
    </div>
  );
}