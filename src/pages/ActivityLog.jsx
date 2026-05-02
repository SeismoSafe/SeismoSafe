import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import "./ActivityLog.css";

export default function ActivityLog() {
  const [logs,    setLogs]    = useState([]);
  const [filter,  setFilter]  = useState("all");
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  // ── Fetch logs from Supabase ──────────────────────────────
  useEffect(() => {
    fetchLogs();

    // Real-time: new login/logout appears instantly
    const channel = supabase
      .channel("activity_log_changes")
      .on("postgres_changes", {
        event:  "INSERT",
        schema: "public",
        table:  "activity_log",
      }, (payload) => {
        setLogs((prev) => [payload.new, ...prev]);
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  async function fetchLogs() {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("activity_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      setError("Failed to load activity log.");
    } else {
      setLogs(data ?? []);
    }

    setLoading(false);
  }

  function formatDate(ts) {
    const d    = new Date(ts);
    const now  = new Date();
    const diff = Math.floor((now - d) / 86400000);
    if (diff === 0) return "Today";
    if (diff === 1) return "Yesterday";
    return `${diff} days ago`;
  }

  function formatTime(ts) {
    return new Date(ts).toLocaleTimeString("en-US", {
      hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
    });
  }

  const filtered =
    filter === "in"  ? logs.filter((l) => l.type === "in")  :
    filter === "out" ? logs.filter((l) => l.type === "out") :
    logs;

  const totalIn  = logs.filter((l) => l.type === "in").length;
  const totalOut = logs.filter((l) => l.type === "out").length;

  return (
    <div className="actlog-page">

      <div className="actlog-header">
        <div>
          <h2 className="actlog-header__title">Activity Log</h2>
          <p className="actlog-header__sub">Admin login and logout history — synced from Supabase</p>
        </div>
      </div>

      {/* Summary */}
      <div className="actlog-summary">
        <div className="actlog-scard">
          <div className="actlog-scard__label">Total Sessions</div>
          <div className="actlog-scard__val" style={{ color: "#2563eb" }}>{loading ? "—" : logs.length}</div>
        </div>
        <div className="actlog-scard">
          <div className="actlog-scard__label">Logins</div>
          <div className="actlog-scard__val" style={{ color: "#16a34a" }}>{loading ? "—" : totalIn}</div>
        </div>
        <div className="actlog-scard">
          <div className="actlog-scard__label">Logouts</div>
          <div className="actlog-scard__val" style={{ color: "#dc2626" }}>{loading ? "—" : totalOut}</div>
        </div>
      </div>

      {/* Table card */}
      <div className="actlog-card">
        <div className="actlog-toolbar">
          <div className="actlog-tabs">
            {[["all","All"],["in","Login"],["out","Logout"]].map(([key, lbl]) => (
              <button
                key={key}
                className={`actlog-tab actlog-tab--${key} ${filter === key ? "actlog-tab--active" : ""}`}
                onClick={() => setFilter(key)}
              >
                {lbl}
              </button>
            ))}
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:"10px" }}>
            <span className="actlog-count">{filtered.length} record{filtered.length !== 1 ? "s" : ""}</span>
            <button className="refresh-btn" onClick={fetchLogs} title="Refresh">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
                <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
              </svg>
            </button>
          </div>
        </div>

        {loading && (
          <div className="actlog-loading">
            <div className="spinner" />
            <span>Loading activity log...</span>
          </div>
        )}

        {!loading && error && (
          <div className="actlog-error">{error}</div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="actlog-empty">No activity records found.</div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <table className="actlog-table">
            <thead>
              <tr>
                <th style={{ width:"15%" }}>Date</th>
                <th style={{ width:"15%" }}>Time</th>
                <th style={{ width:"50%" }}>Event</th>
                <th style={{ width:"20%" }}>Type</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((entry) => (
                <tr key={entry.id} className={`actlog-row actlog-row--${entry.type}`}>
                  <td className="actlog-time">{formatDate(entry.created_at)}</td>
                  <td className="actlog-time">{formatTime(entry.created_at)}</td>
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