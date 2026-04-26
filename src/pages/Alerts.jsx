import { useState } from "react";
import "./Alerts.css";

// ── Mock alert history data ───────────────────────────────────
// Replace with real data from your backend/API later
const INITIAL_ALERTS = [
  { id: 1, time: "08:15:32", date: "Today",      msg: "Strong vibration detected — evacuate!",  level: "strong", buzzer: true  },
  { id: 2, time: "08:13:10", date: "Today",      msg: "Mild vibration detected",                level: "mild",   buzzer: false },
  { id: 3, time: "08:12:04", date: "Today",      msg: "System started. All nodes online.",      level: "normal", buzzer: false },
  { id: 4, time: "17:45:21", date: "Yesterday",  msg: "Strong vibration detected — evacuate!",  level: "strong", buzzer: true  },
  { id: 5, time: "14:22:08", date: "Yesterday",  msg: "Mild vibration detected",                level: "mild",   buzzer: false },
  { id: 6, time: "09:10:55", date: "Yesterday",  msg: "System restarted after power loss.",     level: "normal", buzzer: false },
  { id: 7, time: "11:03:44", date: "2 days ago", msg: "Mild vibration detected",                level: "mild",   buzzer: false },
  { id: 8, time: "08:00:01", date: "2 days ago", msg: "System started. All nodes online.",      level: "normal", buzzer: false },
];

// ── Filter tabs ───────────────────────────────────────────────
const FILTERS = ["all", "strong", "mild", "normal"];

// ── Level badge ───────────────────────────────────────────────
function LevelBadge({ level }) {
  return (
    <span className={`level-badge level-badge--${level}`}>
      {level.charAt(0).toUpperCase() + level.slice(1)}
    </span>
  );
}

// ── Buzzer badge ──────────────────────────────────────────────
function BuzzerBadge({ active }) {
  return (
    <span className={`buzzer-badge buzzer-badge--${active ? "on" : "off"}`}>
      {active ? "ON" : "OFF"}
    </span>
  );
}

// ── Summary cards ─────────────────────────────────────────────
function SummaryCards({ alerts }) {
  const total  = alerts.length;
  const strong = alerts.filter((a) => a.level === "strong").length;
  const mild   = alerts.filter((a) => a.level === "mild").length;
  const normal = alerts.filter((a) => a.level === "normal").length;

  return (
    <div className="summary-row">
      <div className="summary-card">
        <div className="summary-label">Total events</div>
        <div className="summary-value summary-value--muted">{total}</div>
      </div>
      <div className="summary-card">
        <div className="summary-label">Strong shakes</div>
        <div className="summary-value summary-value--red">{strong}</div>
      </div>
      <div className="summary-card">
        <div className="summary-label">Mild shakes</div>
        <div className="summary-value summary-value--amber">{mild}</div>
      </div>
      <div className="summary-card">
        <div className="summary-label">Normal events</div>
        <div className="summary-value summary-value--green">{normal}</div>
      </div>
    </div>
  );
}

// ── Alerts page ───────────────────────────────────────────────
export default function Alerts() {
  const [filter,  setFilter]  = useState("all");
  const [alerts]              = useState(INITIAL_ALERTS);

  const filtered = filter === "all"
    ? alerts
    : alerts.filter((a) => a.level === filter);

  return (
    <div className="alerts-page">

      {/* ── Summary cards ── */}
      <SummaryCards alerts={alerts} />

      {/* ── Filter tabs ── */}
      <div className="filter-row">
        {FILTERS.map((f) => (
          <button
            key={f}
            className={`filter-btn filter-btn--${f} ${filter === f ? "filter-btn--active" : ""}`}
            onClick={() => setFilter(f)}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
        <span className="filter-count">{filtered.length} event{filtered.length !== 1 ? "s" : ""}</span>
      </div>

      {/* ── Alert table ── */}
      <div className="alerts-card">
        {filtered.length === 0 ? (
          <div className="alerts-empty">No events found for this filter.</div>
        ) : (
          <table className="alerts-table">
            <thead>
              <tr>
                <th style={{ width: "10%" }}>Date</th>
                <th style={{ width: "10%" }}>Time</th>
                <th style={{ width: "45%" }}>Event</th>
                <th style={{ width: "18%" }}>Level</th>
                <th style={{ width: "17%" }}>Buzzer</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((alert) => (
                <tr key={alert.id} className={`alert-row alert-row--${alert.level}`}>
                  <td className="cell-muted">{alert.date}</td>
                  <td className="cell-muted">{alert.time}</td>
                  <td className="cell-msg">{alert.msg}</td>
                  <td><LevelBadge level={alert.level} /></td>
                  <td><BuzzerBadge active={alert.buzzer} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

    </div>
  );
}