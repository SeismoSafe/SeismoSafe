import { useState, useEffect, useRef } from "react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from "recharts";
import "./Dashboard.css";

// ── Helpers ───────────────────────────────────────────────────
function rand(min, max) { return Math.random() * (max - min) + min; }
function pad(n) { return String(n).padStart(2, "0"); }
function nowStr() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
function fmtUptime(s) {
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  if (h > 0) return `${h}h ${pad(m % 60)}m`;
  return `${m}:${pad(s % 60)}`;
}

// ── Thresholds ────────────────────────────────────────────────
const MILD_THRESHOLD   = 0.25;
const STRONG_THRESHOLD = 0.55;

// ── Sensor config per mode ────────────────────────────────────
const MODE_CFG = {
  normal: { x: [0.01, 0.06], y: [0.01, 0.05], z: [0.02, 0.07] },
  mild:   { x: [0.10, 0.28], y: [0.08, 0.22], z: [0.12, 0.30] },
  strong: { x: [0.50, 1.10], y: [0.45, 0.95], z: [0.55, 1.20] },
};

// ── Intensity helpers ─────────────────────────────────────────
function getIntensity(x, y, z) {
  return Math.sqrt(x * x + y * y + z * z);
}
function getStatus(intensity) {
  if (intensity >= STRONG_THRESHOLD) return "strong";
  if (intensity >= MILD_THRESHOLD)   return "mild";
  return "normal";
}

// ── Play alarm beep ───────────────────────────────────────────
function playBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 400, 800].forEach((delay) => {
      setTimeout(() => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.connect(g); g.connect(ctx.destination);
        o.frequency.value = 920;
        g.gain.setValueAtTime(0.25, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
        o.start(ctx.currentTime); o.stop(ctx.currentTime + 0.3);
      }, delay);
    });
  } catch (_e) {
    // Audio not supported — silently ignore
  }
}

// ── Stat card ─────────────────────────────────────────────────
function StatCard({ label, value, sub, color }) {
  return (
    <div className="stat-card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value stat-value--${color}`}>{value}</div>
      <div className="stat-sub">{sub}</div>
    </div>
  );
}

// ── Alert panel ───────────────────────────────────────────────
function AlertPanel({ status, ts }) {
  const msgs = {
    normal: "No activity detected",
    mild:   "Minor vibration detected — stay alert",
    strong: "STRONG VIBRATION DETECTED — evacuate now!",
  };
  const buzzer = status === "strong" ? "ON" : "OFF";

  return (
    <div className={`alert-panel alert-panel--${status}`}>
      <div className="alert-msg">{msgs[status]}</div>
      <div className="alert-meta">
        <span>Buzzer: <strong>{buzzer}</strong></span>
        {ts && <span>Last alert: {ts}</span>}
      </div>
    </div>
  );
}

// ── Intensity indicator ───────────────────────────────────────
function IntensityIndicator({ status, intensity }) {
  const labels = {
    normal: "Normal — no vibration",
    mild:   "Mild shake detected",
    strong: "Strong shake — possible earthquake!",
  };
  return (
    <div className={`intensity-card intensity-card--${status}`}>
      <div className={`intensity-dot intensity-dot--${status}`}>
        {status === "normal" && <CheckIcon />}
        {status === "mild"   && <WarnIcon  />}
        {status === "strong" && <DangerIcon />}
      </div>
      <div>
        <div className={`intensity-label intensity-label--${status}`}>{labels[status]}</div>
        <div className="intensity-sub">{intensity.toFixed(3)} g total acceleration</div>
      </div>
    </div>
  );
}

// ── Raw values ────────────────────────────────────────────────
function RawValues({ x, y, z }) {
  return (
    <div className="raw-grid">
      {[["X", x], ["Y", y], ["Z", z]].map(([axis, val]) => (
        <div key={axis} className="raw-card">
          <div className="raw-axis">{axis}-axis</div>
          <div className="raw-val">{val.toFixed(3)}</div>
          <div className="raw-unit">m/s²</div>
        </div>
      ))}
    </div>
  );
}

// ── Event log row ─────────────────────────────────────────────
function EventLog({ log }) {
  return (
    <div className="event-log">
      <div className="section-label">Recent seismic events</div>
      <table className="log-table">
        <thead>
          <tr>
            <th>Time</th>
            <th>Event</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {log.map((row, i) => (
            <tr key={i}>
              <td className="log-time-cell">{row.time}</td>
              <td>{row.msg}</td>
              <td><span className={`status-pill status-pill--${row.status}`}>{row.status}</span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Device summary ────────────────────────────────────────────
function DeviceSummary() {
  const devices = [
    { name: "Node A", id: "NBSC-SA-001", loc: "Main Bldg Rm 101",    online: true  },
    { name: "Node B", id: "NBSC-SB-002", loc: "Science Hall Rm 205", online: true  },
    { name: "Node C", id: "NBSC-SC-003", loc: "Admin Bldg Rm 102",   online: false },
  ];
  return (
    <div className="device-summary">
      <div className="section-label">Device summary</div>
      {devices.map((d) => (
        <div key={d.id} className="device-row">
          <div>
            <div className="device-name">{d.name} <span className="device-id">— {d.id}</span></div>
            <div className="device-loc">{d.loc}</div>
          </div>
          <div className={`device-status device-status--${d.online ? "on" : "off"}`}>
            <span className={`status-dot status-dot--${d.online ? "on" : "off"}`} />
            {d.online ? "Online" : "Offline"}
          </div>
        </div>
      ))}
    </div>
  );
}

// ── Small SVG icons ───────────────────────────────────────────
function CheckIcon()  { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polyline points="20,6 9,17 4,12"/></svg>; }
function WarnIcon()   { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="12" y1="8" x2="12" y2="13"/><circle cx="12" cy="17" r="1" fill="currentColor"/></svg>; }
function DangerIcon() { return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><polygon points="12,2 22,20 2,20"/><line x1="12" y1="9" x2="12" y2="14"/><circle cx="12" cy="17.5" r="1" fill="currentColor"/></svg>; }

// ── Dashboard page ────────────────────────────────────────────
export default function Dashboard() {
  const [chartData,   setChartData]   = useState([]);
  const [latest,      setLatest]      = useState({ x: 0.03, y: 0.02, z: 0.04 });
  const [status,      setStatus]      = useState("normal");
  const [alertTs,     setAlertTs]     = useState(null);
  const [uptime,      setUptime]      = useState(0);
  const [lastUpdated, setLastUpdated] = useState(nowStr());
  const [eventLog,    setEventLog]    = useState([
    { time: nowStr(), msg: "System started. All nodes online.", status: "normal" },
    { time: nowStr(), msg: "Baseline calibration complete.",    status: "normal" },
  ]);

  // Simulated mode — change to "mild" or "strong" for testing
  // In production, replace tick() with real WebSocket/API data
  const simMode = useRef("normal");

  useEffect(() => {
    // ── Sensor tick every 1 second ──
    const sensorInterval = setInterval(() => {
      const cfg = MODE_CFG[simMode.current];
      const x   = rand(cfg.x[0], cfg.x[1]);
      const y   = rand(cfg.y[0], cfg.y[1]);
      const z   = rand(cfg.z[0], cfg.z[1]);
      const intensity = getIntensity(x, y, z);
      const newStatus = getStatus(intensity);
      const ts  = nowStr();

      setLatest({ x, y, z });
      setLastUpdated(ts);

      // Update chart — keep last 30 points
      setChartData((prev) => {
        const next = [...prev, { time: ts, x: +x.toFixed(3), y: +y.toFixed(3), z: +z.toFixed(3) }];
        return next.slice(-30);
      });

      // Status change → log event + beep if strong
      setStatus((prev) => {
        if (newStatus !== prev) {
          setAlertTs(ts);
          setEventLog((log) => [
            {
              time: ts,
              msg:
                newStatus === "strong" ? "Strong vibration detected — evacuate!" :
                newStatus === "mild"   ? "Mild vibration detected" :
                "Vibration returned to normal",
              status: newStatus,
            },
            ...log,
          ].slice(0, 8));
          if (newStatus === "strong") playBeep();
        }
        return newStatus;
      });
    }, 1000);

    // ── Uptime counter ──
    const uptimeInterval = setInterval(() => setUptime((u) => u + 1), 1000);

    return () => {
      clearInterval(sensorInterval);
      clearInterval(uptimeInterval);
    };
  }, []);

  const intensity = getIntensity(latest.x, latest.y, latest.z);

  const statusColor = { normal: "green", mild: "amber", strong: "red" }[status];

  return (
    <div className="dashboard">

      {/* ── Row 1: Stat cards ── */}
      <div className="stat-row">
        <StatCard label="Device"       value="Online"              sub="NBSC-SA-001 · Node A"  color="green" />
        <StatCard label="Intensity"    value={`${intensity.toFixed(3)}g`} sub="total acceleration" color={statusColor} />
        <StatCard label="Status"       value={status.charAt(0).toUpperCase() + status.slice(1)} sub="current state" color={statusColor} />
        <StatCard label="Last updated" value={lastUpdated}         sub="auto every 1s"         color="muted" />
        <StatCard label="Uptime"       value={fmtUptime(uptime)}  sub="since boot"            color="muted" />
      </div>

      {/* ── Row 2: Chart + right column ── */}
      <div className="mid-row">

        {/* Live chart */}
        <div className="chart-card">
          <div className="section-label">Live vibration — X, Y, Z axes (last 30 s)</div>
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={chartData} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#2d3148" />
              <XAxis dataKey="time" tick={false} stroke="#2d3148" />
              <YAxis tick={{ fontSize: 10, fill: "#64748b" }} stroke="#2d3148" />
              <Tooltip
                contentStyle={{ background: "#1a1d27", border: "0.5px solid #2d3148", borderRadius: 8, fontSize: 11 }}
                labelStyle={{ color: "#64748b" }}
              />
              <Legend wrapperStyle={{ fontSize: 11, color: "#64748b" }} />
              <Line type="monotone" dataKey="x" stroke="#378ADD" dot={false} strokeWidth={1.5} name="X-axis" />
              <Line type="monotone" dataKey="y" stroke="#1D9E75" dot={false} strokeWidth={1.5} name="Y-axis" />
              <Line type="monotone" dataKey="z" stroke="#D85A30" dot={false} strokeWidth={1.5} name="Z-axis" />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Right column */}
        <div className="right-col">
          <AlertPanel status={status} ts={alertTs} />
          <IntensityIndicator status={status} intensity={intensity} />
          <RawValues x={latest.x} y={latest.y} z={latest.z} />
        </div>
      </div>

      {/* ── Row 3: Event log + Device summary ── */}
      <div className="bot-row">
        <EventLog log={eventLog} />
        <DeviceSummary />
      </div>

    </div>
  );
}