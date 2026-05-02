import { useState } from "react";
import "./ActivityLog.css";

export default function ActivityLog({ activityLog = [] }) {
  const [filter, setFilter] = useState("all");

  // Merge live log with some seed entries for demo
  const seedLog = [
    { time: "08:00:01", event: "admin logged in",  type: "in"  },
    { time: "07:55:30", event: "admin logged out", type: "out" },
    { time: "07:30:10", event: "admin logged in",  type: "in"  },
  ];

  const combined = [...activityLog, ...seedLog];

  const filtered =
    filter === "in"  ? combined.filter((e) => e.type === "in")  :
    filter === "out" ? combined.filter((e) => e.type === "out") :
    combined;

  const totalIn  = combined.filter((e) => e.type === "in").length;
  const totalOut = combined.filter((e) => e.type === "out").length;

  return (
    <div className="actlog-page">

      <div className="actlog-header">
        <div>
          <h2 className="actlog-header__title">Activity Log</h2>
          <p className="actlog-header__sub">Admin login and logout history for NBSC Seismo-Safe</p>
        </div>
      </div>

      {/* Summary */}
      <div className="actlog-summary">
        <div className="actlog-scard">
          <div className="actlog-scard__label">Total Sessions</div>
          <div className="actlog-scard__val" style={{ color:"#2563eb" }}>{combined.length}</div>
        </div>
        <div className="actlog-scard">
          <div className="actlog-scard__label">Logins</div>
          <div className="actlog-scard__val" style={{ color:"#16a34a" }}>{totalIn}</div>
        </div>
        <div className="actlog-scard">
          <div className="actlog-scard__label">Logouts</div>
          <div className="actlog-scard__val" style={{ color:"#dc2626" }}>{totalOut}</div>
        </div>
      </div>

      {/* Table card */}
      <div className="actlog-card">
        <div className="actlog-toolbar">
          <div className="actlog-tabs">
            {[["all","All"], ["in","Login"], ["out","Logout"]].map(([key, lbl]) => (
              <button
                key={key}
                className={`actlog-tab actlog-tab--${key} ${filter === key ? "actlog-tab--active" : ""}`}
                onClick={() => setFilter(key)}
              >
                {lbl}
              </button>
            ))}
          </div>
          <span className="actlog-count">{filtered.length} record{filtered.length !== 1 ? "s" : ""}</span>
        </div>

        {filtered.length === 0 ? (
          <div className="actlog-empty">No activity records found.</div>
        ) : (
          <table className="actlog-table">
            <thead>
              <tr>
                <th style={{width:"25%"}}>Time</th>
                <th style={{width:"55%"}}>Event</th>
                <th style={{width:"20%"}}>Type</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry, i) => (
                <tr key={i} className={`actlog-row actlog-row--${entry.type}`}>
                  <td className="actlog-time">{entry.time}</td>
                  <td className="actlog-event">{entry.event}</td>
                  <td>
                    <span className={`actlog-badge actlog-badge--${entry.type}`}>
                      {entry.type === "in" ? "Login" : "Logout"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

    </div>
  );
}