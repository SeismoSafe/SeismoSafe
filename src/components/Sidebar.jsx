import "./Sidebar.css";

// ── Icons ─────────────────────────────────────────────────────
function IconGrid()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>; }
function IconAlert()  { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>; }
function IconDevice() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>; }
function IconLogout() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>; }
function IconWave()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><polyline points="2,14 6,10 10,16 14,6 18,12 22,8"/></svg>; }
function IconBurger() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6"  x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>; }

// ── Nav items config ──────────────────────────────────────────
const NAV_ITEMS = [
  { key: "dashboard", label: "Dashboard", Icon: IconGrid   },
  { key: "alerts",    label: "Alerts",    Icon: IconAlert  },
  { key: "devices",   label: "Devices",   Icon: IconDevice },
];

// ── Sidebar component ─────────────────────────────────────────
export default function Sidebar({
  open,
  activePage,
  onNavigate,
  onToggle,
  onLogout,
  user,
  activityLog,
}) {
  return (
    <aside className={`sidebar ${open ? "sidebar--open" : "sidebar--collapsed"}`}>

      {/* ── Brand + burger ── */}
      <div className="sb-top">
        <button className="burger-btn" onClick={onToggle} title="Toggle menu">
          <IconBurger />
        </button>
        {open && (
          <div className="sb-brand">
            <div className="sb-logo"><IconWave /></div>
            <div>
              <div className="sb-title">Seismo-Safe</div>
              <div className="sb-sub">NBSC</div>
            </div>
          </div>
        )}
      </div>

      {/* ── Navigation ── */}
      <nav className="sb-nav">
        {open && <span className="sb-section-label">Monitor</span>}
        {NAV_ITEMS.map(({ key, label, Icon }) => (
          <button
            key={key}
            className={`nav-item ${activePage === key ? "nav-item--active" : ""}`}
            onClick={() => onNavigate(key)}
            title={!open ? label : undefined}
          >
            <span className="nav-icon"><Icon /></span>
            {open && <span className="nav-label">{label}</span>}
          </button>
        ))}
      </nav>

      {/* ── Activity log (only when open) ── */}
      {open && (
        <div className="sb-log">
          <span className="sb-section-label">Admin activity</span>
          <div className="log-list">
            {activityLog.length === 0 ? (
              <p className="log-empty">No activity yet.</p>
            ) : (
              activityLog.slice(0, 5).map((entry, i) => (
                <div key={i} className="log-entry">
                  <span className="log-time">{entry.time}</span>
                  <span className={`log-text log-text--${entry.type}`}>
                    {entry.event}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ── User + logout ── */}
      <div className="sb-footer">
        <div className="avatar">{user?.username?.[0]?.toUpperCase() ?? "A"}</div>
        {open && (
          <div className="sb-user">
            <span className="sb-username">{user?.username ?? "admin"}</span>
            <span className="sb-role">{user?.role ?? "Staff"}</span>
          </div>
        )}
        <button
          className="logout-btn"
          onClick={onLogout}
          title="Log out"
        >
          <IconLogout />
        </button>
      </div>

    </aside>
  );
}