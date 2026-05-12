import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import "./Alerts.css";

const FILTERS = ["all", "strong", "mild", "normal"];

// Shared query — module-level so it's never recreated
async function loadAlerts() {
  const { data, error } = await supabase
    .from("seismic_events")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) throw error;
  return data ?? [];
}

export default function Alerts() {
  const [alerts,  setAlerts]  = useState([]);
  const [filter,  setFilter]  = useState("all");
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  // ── Manual refresh ────────────────────────────────────────
  async function fetchAlerts() {
    setLoading(true);
    setError(null);
    try {
      const data = await loadAlerts();
      setAlerts(data);
    } catch {
      setError("Failed to load alerts. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  // ── Mount: initial fetch + realtime ───────────────────────
  useEffect(() => {
    let active = true;

    async function init() {
      setLoading(true);
      setError(null);
      try {
        const data = await loadAlerts();
        if (active) setAlerts(data);
      } catch {
        if (active) setError("Failed to load alerts. Please try again.");
      } finally {
        if (active) setLoading(false);
      }
    }

    init();

    // Real-time: new events appear instantly
    const channel = supabase
      .channel("seismic_events_changes")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "seismic_events" },
        (payload) => setAlerts((prev) => [payload.new, ...prev])
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []); // ✅ runs once on mount

  // ── Filter ────────────────────────────────────────────────
  const filtered = filter === "all"
    ? alerts
    : alerts.filter((a) => a.level === filter);

  const counts = {
    total:  alerts.length,
    strong: alerts.filter((a) => a.level === "strong").length,
    mild:   alerts.filter((a) => a.level === "mild").length,
    normal: alerts.filter((a) => a.level === "normal").length,
  };

  // ── Date / time formatters ─────────────────────────────────
  // Schema: created_at timestamptz — no separate `time` column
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

  return (
    <div className="alerts-page">

      {/* ── Summary cards ── */}
      <div className="summary-row">
        {[
          { label: "Total Events",  val: counts.total,  color: "#2563eb" },
          { label: "Strong Shakes", val: counts.strong, color: "#dc2626" },
          { label: "Mild Shakes",   val: counts.mild,   color: "#d97706" },
          { label: "Normal Events", val: counts.normal, color: "#16a34a" },
        ].map((c) => (
          <div className="summary-card" key={c.label}>
            <div className="summary-card__label">{c.label}</div>
            <div className="summary-card__val" style={{ color: c.color }}>
              {loading ? "—" : c.val}
            </div>
          </div>
        ))}
      </div>

      {/* ── Table card ── */}
      <div className="alerts-card">
        <div className="alerts-toolbar">
          <div className="filter-tabs">
            {FILTERS.map((f) => (
              <button
                key={f}
                className={`ftab ftab--${f} ${filter === f ? "ftab--active" : ""}`}
                onClick={() => setFilter(f)}
              >
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <span className="filter-count">
              {filtered.length} event{filtered.length !== 1 ? "s" : ""}
            </span>
            <button className="refresh-btn" onClick={fetchAlerts} title="Refresh">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                   strokeLinecap="round" strokeLinejoin="round">
                <polyline points="23 4 23 10 17 10"/>
                <polyline points="1 20 1 14 7 14"/>
                <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
              </svg>
            </button>
          </div>
        </div>

        {loading && (
          <div className="alerts-loading">
            <div className="spinner" />
            <span>Loading alerts...</span>
          </div>
        )}

        {!loading && error && (
          <div className="alerts-error">{error}</div>
        )}

        {!loading && !error && filtered.length === 0 && (
          <div className="alerts-empty">
            {filter === "all" ? "No seismic events recorded yet." : `No ${filter} events found.`}
          </div>
        )}

        {!loading && !error && filtered.length > 0 && (
          <table className="alerts-table">
            <thead>
              <tr>
                <th style={{ width: "12%" }}>Date</th>
                <th style={{ width: "12%" }}>Time</th>
                <th style={{ width: "36%" }}>Event</th>
                <th style={{ width: "12%" }}>Intensity</th>
                <th style={{ width: "14%" }}>Level</th>
                <th style={{ width: "14%" }}>Buzzer</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.id} className={`arow arow--${a.level}`}>
                  {/* created_at is the timestamp — no separate `time` column in schema */}
                  <td className="td-muted">{formatDate(a.created_at)}</td>
                  <td className="td-muted">{formatTime(a.created_at)}</td>
                  <td className="td-msg">{a.message}</td>
                  <td className="td-muted">
                    {a.intensity != null ? `${parseFloat(a.intensity).toFixed(3)}g` : "—"}
                  </td>
                  <td>
                    <span className={`badge badge--${a.level}`}>
                      {a.level.charAt(0).toUpperCase() + a.level.slice(1)}
                    </span>
                  </td>
                  <td>
                    <span className={`buzzer buzzer--${a.buzzer ? "on" : "off"}`}>
                      {a.buzzer ? "ON" : "OFF"}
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