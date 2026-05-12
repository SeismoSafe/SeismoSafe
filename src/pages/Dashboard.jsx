import { useState, useEffect, useRef } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import { supabase } from "../lib/supabase";
import "./Dashboard.css";

const DEVICE_ID = "NBSC-SA-001";

// ── Helpers ───────────────────────────────────────────────────
function pad(n) { return String(n).padStart(2, "0"); }
function nowStr() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
function fmtUptime(s) {
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${pad(m % 60)}m`;
  return `${m}m ${pad(s % 60)}s`;
}
function getIntensity(x, y, z) { return Math.sqrt(x * x + y * y + z * z); }

function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 400, 800].forEach((delay) => {
      setTimeout(() => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.frequency.value = 920;
        g.gain.setValueAtTime(0.25, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        o.start(ctx.currentTime); o.stop(ctx.currentTime + 0.3);
      }, delay);
    });
  } catch (err) {
    console.warn("Audio not supported:", err);
  }
}

// ── Export helpers ────────────────────────────────────────────
function exportCSV(data) {
  const rows = ["Timestamp,X (m/s²),Y (m/s²),Z (m/s²),Intensity (g)"];
  data.forEach((d) =>
    rows.push(`${d.time},${d.x},${d.y},${d.z},${d.intensity ?? getIntensity(d.x, d.y, d.z).toFixed(3)}`)
  );
  const blob = new Blob([rows.join("\n")], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = `seismo-data-${nowStr().replace(/:/g, "-")}.csv`; a.click();
}

function exportJSON(data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = `seismo-data-${nowStr().replace(/:/g, "-")}.json`; a.click();
}

// ── Stat card ─────────────────────────────────────────────────
function StatCard({ icon, label, value, sub, accent }) {
  return (
    <div className="stat-card">
      <div className="stat-card__icon" style={{ background: accent + "18", color: accent }}>{icon}</div>
      <div className="stat-card__body">
        <div className="stat-card__label">{label}</div>
        <div className="stat-card__value" style={{ color: accent }}>{value}</div>
        <div className="stat-card__sub">{sub}</div>
      </div>
    </div>
  );
}

// ── Custom tooltip ────────────────────────────────────────────
function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="chart-tooltip">
      <div className="chart-tooltip__time">{label}</div>
      {payload.map((p) => (
        <div key={p.name} className="chart-tooltip__row">
          <span className="chart-tooltip__dot" style={{ background: p.color }} />
          <span>{p.name}: <strong>{p.value}</strong> m/s²</span>
        </div>
      ))}
    </div>
  );
}

// ── Dashboard ─────────────────────────────────────────────────
export default function Dashboard() {
  const [chartData,   setChartData]   = useState([]);
  const [latest,      setLatest]      = useState(null);
  const [device,      setDevice]      = useState(null);
  const [status,      setStatus]      = useState("normal");
  const [alertTs,     setAlertTs]     = useState(null);
  const [uptime,      setUptime]      = useState(0);
  const [lastUpdated, setLastUpdated] = useState("--:--:--");
  const [eventLog,    setEventLog]    = useState([]);
  const [showExport,  setShowExport]  = useState(false);
  const exportRef  = useRef(null);
  const prevStatus = useRef("normal");

  // ── Load initial data ──────────────────────────────────────
  useEffect(() => {
    async function loadInitialData() {
      const [readingsResult, eventsResult, deviceResult] = await Promise.all([
        supabase
          .from("sensor_readings")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(40),
        supabase
          .from("seismic_events")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(8),
        supabase
          .from("devices")
          .select("*")
          .eq("device_id", DEVICE_ID)
          .single(),
      ]);

      // ── Device ──────────────────────────────────────────────
      if (deviceResult.error) {
        console.error("Device fetch error:", deviceResult.error.message);
      } else if (deviceResult.data) {
        setDevice(deviceResult.data);
      }

      // ── Sensor readings ─────────────────────────────────────
      if (readingsResult.error) {
        console.error("Sensor fetch error:", readingsResult.error.message);
      } else if (readingsResult.data && readingsResult.data.length > 0) {
        const sorted = [...readingsResult.data].reverse(); // oldest → newest for chart

        setChartData(sorted.map((r) => ({
          time:      new Date(r.created_at).toLocaleTimeString("en-US", { hour12: false }),
          x:         r.x,
          y:         r.y,
          z:         r.z,
          intensity: r.intensity,
        })));

        const last = sorted[sorted.length - 1];
        setLatest({ x: last.x, y: last.y, z: last.z });
        setStatus(last.level);
        prevStatus.current = last.level;
        setLastUpdated(new Date(last.created_at).toLocaleTimeString("en-US", { hour12: false }));
      }

      // ── Seismic events ──────────────────────────────────────
      // schema has no `time` column — derive from created_at
      if (eventsResult.error) {
        console.error("Events fetch error:", eventsResult.error.message);
      } else if (eventsResult.data && eventsResult.data.length > 0) {
        setEventLog(eventsResult.data.map((e) => ({
          time:   new Date(e.created_at).toLocaleTimeString("en-US", { hour12: false }),
          msg:    e.message,
          status: e.level,
        })));
      }
    }

    loadInitialData();
  }, []);

  // ── Real-time: sensor_readings ─────────────────────────────
  useEffect(() => {
    const channel = supabase
      .channel("sensor_readings_live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "sensor_readings" },
        (payload) => {
          const r         = payload.new;
          const ts        = new Date(r.created_at).toLocaleTimeString("en-US", { hour12: false });
          const newStatus = r.level;

          setLatest({ x: r.x, y: r.y, z: r.z });
          setLastUpdated(ts);
          setChartData((prev) => [
            ...prev,
            { time: ts, x: r.x, y: r.y, z: r.z, intensity: r.intensity },
          ].slice(-40));

          if (newStatus !== prevStatus.current) {
            setAlertTs(ts);
            setStatus(newStatus);
            const msg =
              newStatus === "strong" ? "Strong vibration — evacuate!" :
              newStatus === "mild"   ? "Mild vibration detected"       :
                                       "Vibration returned to normal";
            setEventLog((log) => [{ time: ts, msg, status: newStatus }, ...log].slice(0, 8));
            if (newStatus === "strong") playBeep();
            prevStatus.current = newStatus;
          }
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  // ── Real-time: seismic_events ──────────────────────────────
  useEffect(() => {
    const channel = supabase
      .channel("seismic_events_live")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "seismic_events" },
        (payload) => {
          const e  = payload.new;
          // schema: no `time` column — derive from created_at
          const ts = new Date(e.created_at).toLocaleTimeString("en-US", { hour12: false });
          setEventLog((log) => [{
            time:   ts,
            msg:    e.message,
            status: e.level,
          }, ...log].slice(0, 8));
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  // ── Real-time: devices ─────────────────────────────────────
  useEffect(() => {
    const channel = supabase
      .channel("devices_live")
      .on(
        "postgres_changes",
        {
          event:  "UPDATE",
          schema: "public",
          table:  "devices",
          filter: `device_id=eq.${DEVICE_ID}`,
        },
        (payload) => setDevice(payload.new)
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  // ── Uptime counter ─────────────────────────────────────────
  useEffect(() => {
    const t = setInterval(() => setUptime((u) => u + 1), 1000);
    return () => clearInterval(t);
  }, []);

  // ── Outside click for export dropdown ─────────────────────
  useEffect(() => {
    function handleClick(e) {
      if (exportRef.current && !exportRef.current.contains(e.target)) setShowExport(false);
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const deviceOnline = device?.online ?? false;
  const intensity    = latest ? getIntensity(latest.x, latest.y, latest.z) : 0;
  const accentColor  = { normal: "#16a34a", mild: "#d97706", strong: "#dc2626" }[status];
  const statusLabel  = { normal: "Normal",  mild: "Mild Shake", strong: "Strong Shake" }[status];

  return (
    <div className="dashboard">

      {/* ── Alert banner ── */}
      {status !== "normal" && (
        <div className={`alert-banner alert-banner--${status}`}>
          <span className="alert-banner__icon">
            {status === "strong" ? "🚨" : "⚠️"}
          </span>
          <div>
            <strong>
              {status === "strong"
                ? "STRONG VIBRATION DETECTED — Evacuate immediately!"
                : "Mild vibration detected — Stay alert"}
            </strong>
            <span className="alert-banner__ts"> · {alertTs}</span>
          </div>
          <span className="alert-banner__buzzer">
            Buzzer: {status === "strong" ? "ON" : "OFF"}
          </span>
        </div>
      )}

      {/* ── Stat cards ── */}
      <div className="stat-row">
        <StatCard icon={<IconSignal/>}   label="Device Status" value={deviceOnline ? "Online" : "Offline"}  sub={device?.name ?? "NBSC-SA-001"} accent={deviceOnline ? "#2563eb" : "#94a3b8"} />
        <StatCard icon={<IconActivity/>} label="Intensity"     value={`${intensity.toFixed(3)}g`}           sub="total acceleration"            accent={accentColor} />
        <StatCard icon={<IconShield/>}   label="System Status" value={statusLabel}                           sub="current state"                 accent={accentColor} />
        <StatCard icon={<IconClock/>}    label="Last Updated"  value={lastUpdated}                           sub="auto every 1s"                 accent="#7c3aed" />
        <StatCard icon={<IconTimer/>}    label="Uptime"        value={fmtUptime(uptime)}                     sub="since boot"                    accent="#0891b2" />
      </div>

      {/* ── Chart card ── */}
      <div className="chart-card">
        <div className="chart-card__header">
          <div>
            <h2 className="chart-card__title">Live Vibration Monitor</h2>
            <p className="chart-card__sub">Real-time X, Y, Z acceleration — Node A (last 40s)</p>
          </div>
          <div className="export-wrap" ref={exportRef}>
            <button className="export-btn" onClick={() => setShowExport((s) => !s)}>
              <IconDownload /> Download Data
            </button>
            {showExport && (
              <div className="export-dropdown">
                <button onClick={() => { exportCSV(chartData);  setShowExport(false); }}>
                  <IconFile /> Export as CSV
                </button>
                <button onClick={() => { exportJSON(chartData); setShowExport(false); }}>
                  <IconFile /> Export as JSON
                </button>
              </div>
            )}
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="chart-empty">
            <IconActivity />
            <p>Waiting for sensor data...</p>
            <span>Data will appear here once the sensor starts sending readings</span>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
              <XAxis dataKey="time" tick={false} stroke="#94a3b8" />
              <YAxis tick={{ fontSize: 11, fill: "#4b5563" }} stroke="#94a3b8" />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Line type="monotone" dataKey="x" stroke="#3b82f6" dot={false} strokeWidth={2} name="X-axis" activeDot={{ r: 4 }} />
              <Line type="monotone" dataKey="y" stroke="#10b981" dot={false} strokeWidth={2} name="Y-axis" activeDot={{ r: 4 }} />
              <Line type="monotone" dataKey="z" stroke="#f59e0b" dot={false} strokeWidth={2} name="Z-axis" activeDot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* ── Bottom row ── */}
      <div className="dash-bot">

        {/* Sensor readings */}
        <div className="panel">
          <h3 className="panel__title">Sensor Readings</h3>
          <div className="raw-grid">
            {[
              ["X", latest?.x ?? 0, "#3b82f6"],
              ["Y", latest?.y ?? 0, "#10b981"],
              ["Z", latest?.z ?? 0, "#f59e0b"],
            ].map(([ax, val, col]) => (
              <div key={ax} className="raw-card" style={{ borderTop: `3px solid ${col}` }}>
                <div className="raw-card__axis">{ax}-axis</div>
                <div className="raw-card__val">{Number(val).toFixed(3)}</div>
                <div className="raw-card__unit">m/s²</div>
              </div>
            ))}
          </div>
          <div className={`intensity-row intensity-row--${status}`}>
            <div className="intensity-row__dot">
              {status === "normal" ? <IconCheck/> : status === "mild" ? <IconWarn/> : <IconDanger/>}
            </div>
            <div>
              <div className="intensity-row__label">
                {{ normal: "Normal — no vibration", mild: "Mild shake detected", strong: "Strong shake — possible earthquake!" }[status]}
              </div>
              <div className="intensity-row__sub">{intensity.toFixed(3)} g total acceleration</div>
            </div>
          </div>
        </div>

        {/* Recent seismic events */}
        <div className="panel">
          <h3 className="panel__title">Recent Seismic Events</h3>
          {eventLog.length === 0 ? (
            <p className="panel-empty">No seismic events recorded yet.</p>
          ) : (
            <table className="event-table">
              <thead>
                <tr><th>Time</th><th>Event</th><th>Status</th></tr>
              </thead>
              <tbody>
                {eventLog.map((row, i) => (
                  <tr key={i}>
                    <td className="event-table__time">{row.time}</td>
                    <td>{row.msg}</td>
                    <td><span className={`spill spill--${row.status}`}>{row.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Device summary */}
        <div className="panel">
          <h3 className="panel__title">Device</h3>
          <div className="device-block">
            <div className="device-block__header">
              <div className="device-block__icon"><IconMonitor /></div>
              <div>
                <div className="device-block__name">{device?.name ?? "—"}</div>
                <div className="device-block__id">{device?.device_id ?? DEVICE_ID}</div>
              </div>
              <span className="device-block__status">
                <span className="device-block__dot" style={{ background: deviceOnline ? "#22c55e" : "#94a3b8" }} />
                {deviceOnline ? "Online" : "Offline"}
              </span>
            </div>
            <div className="device-block__meta">
              <div><span>Location</span> <strong>{device?.location ?? "—"}</strong></div>
              <div><span>Room</span>     <strong>{device?.room     ?? "—"}</strong></div>
              <div><span>Firmware</span> <strong>{device?.firmware ?? "—"}</strong></div>
              <div><span>Battery</span>  <strong>{device?.battery  != null ? `${device.battery}%` : "—"}</strong></div>
              <div><span>Uptime</span>   <strong>{fmtUptime(uptime)}</strong></div>
              <div><span>Last Seen</span><strong>{lastUpdated}</strong></div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

// ── Icons ─────────────────────────────────────────────────────
const IC = (d) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
function IconSignal()   { return IC(<><line x1="1" y1="6" x2="1" y2="18"/><line x1="6" y1="3" x2="6" y2="21"/><line x1="11" y1="8" x2="11" y2="16"/><line x1="16" y1="5" x2="16" y2="19"/><line x1="21" y1="10" x2="21" y2="14"/></>); }
function IconActivity() { return IC(<><polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/></>); }
function IconShield()   { return IC(<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>); }
function IconClock()    { return IC(<><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></>); }
function IconTimer()    { return IC(<><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></>); }
function IconDownload() { return IC(<><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>); }
function IconFile()     { return IC(<><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></>); }
function IconCheck()    { return IC(<polyline points="20,6 9,17 4,12"/>); }
function IconWarn()     { return IC(<><line x1="12" y1="8" x2="12" y2="13"/><circle cx="12" cy="17" r="1" fill="currentColor"/></>); }
function IconDanger()   { return IC(<><polygon points="12,2 22,20 2,20"/><line x1="12" y1="9" x2="12" y2="14"/><circle cx="12" cy="17.5" r="1" fill="currentColor"/></>); }
function IconMonitor()  { return IC(<><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></>); }