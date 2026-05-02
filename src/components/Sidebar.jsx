import "./Sidebar.css";

// ── Icons ─────────────────────────────────────────────────────
function IconGrid()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>; }
function IconAlert()  { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>; }
function IconDevice() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>; }
function IconLog()    { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>; }
function IconLogout() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>; }
function IconWave()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><polyline points="2,14 6,10 10,16 14,6 18,12 22,8"/></svg>; }
function IconBurger() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="3" y1="6"  x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>; }

// ── Nav items config ──────────────────────────────────────────
const NAV_ITEMS = [
  { key: "dashboard",   label: "Dashboard",    Icon: IconGrid   },
  { key: "alerts",      label: "Alerts",       Icon: IconAlert  },
  { key: "devices",     label: "Device",       Icon: IconDevice },
  { key: "activitylog", label: "Activity Logs", Icon: IconLog   },
];

// ── Sidebar component ─────────────────────────────────────────
export default function Sidebar({
  open,
  activePage,
  onNavigate,
  onToggle,
  onLogout,
  user,
}) {
  return (
    <aside className={`sidebar ${open ? "sidebar--open" : "sidebar--collapsed"}`}>

      {/* ── Brand + burger ── */}
      <div className="sb-top">
        <button className="burger-btn sb-burger--mobile-only" onClick={onToggle} title="Toggle menu">
          <IconBurger />
        </button>
        <div className="sb-brand">
          <div className="sb-logo"><IconWave /></div>
          {open && (
            <div>
              <div className="sb-title">Seismo-Safe</div>
              <div className="sb-sub">NBSC</div>
            </div>
          )}
        </div>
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

      {/* ── User + logout ── */}
      <div className="sb-footer">
        <div className="avatar">{user?.username?.[0]?.toUpperCase() ?? "A"}</div>
        {open && (
          <div className="sb-user">
            <span className="sb-username">{user?.user_metadata?.full_name ?? user?.email?.split("@")[0]}</span>
            <span className="sb-role">Admin</span>
          </div>
        )}
        <button className="logout-btn" onClick={onLogout} title="Log out">
          <IconLogout />
        </button>
      </div>

    </aside>
  );
}