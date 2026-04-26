import "./TopBar.css";


// ── TopBar component ──────────────────────────────────────────
export default function TopBar({ title }) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  const dateStr = now.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });

  return (
    <header className="topbar">
      <h1 className="topbar-title">{title}</h1>
      <div className="topbar-right">
        <div className="live-badge">
          <span className="live-dot" />
          Live
        </div>
        <div className="topbar-datetime">
          <span className="topbar-time">{timeStr}</span>
          <span className="topbar-date">{dateStr}</span>
        </div>
      </div>
    </header>
  );
}