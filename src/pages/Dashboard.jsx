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
  return `${m}m ${pad(s % 60)}s`;
}

const MILD_THRESHOLD   = 0.25;
const STRONG_THRESHOLD = 0.55;

function getIntensity(x, y, z) { return Math.sqrt(x * x + y * y + z * z); }
function getStatus(i) {
  if (i >= STRONG_THRESHOLD) return "strong";
  if (i >= MILD_THRESHOLD)   return "mild";
  return "normal";
}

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
  data.forEach((d) => rows.push(`${d.time},${d.x},${d.y},${d.z},${getIntensity(d.x, d.y, d.z).toFixed(3)}`));
  const blob = new Blob([rows.join("\n")], { type: "text/csv" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = `seismo-data-${nowStr().replace(/:/g,"-")}.csv`; a.click();
}

function exportJSON(data) {
  const out = data.map((d) => ({ ...d, intensity: getIntensity(d.x, d.y, d.z).toFixed(3) }));
  const blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob);
  a.download = `seismo-data-${nowStr().replace(/:/g,"-")}.json`; a.click();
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
  const [latest,      setLatest]      = useState({ x: 0.03, y: 0.02, z: 0.04 });
  const [status,      setStatus]      = useState("normal");
  const [alertTs,     setAlertTs]     = useState(null);
  const [uptime,      setUptime]      = useState(0);
  const [lastUpdated, setLastUpdated] = useState(nowStr());
  const [eventLog,    setEventLog]    = useState([
    { time: nowStr(), msg: "System started. All nodes online.", status: "normal" },
    { time: nowStr(), msg: "Baseline calibration complete.",    status: "normal" },
  ]);
  const [showExport, setShowExport] = useState(false);
  const simMode = useRef("normal");
  const exportRef = useRef(null);

  useEffect(() => {
    const sensorInterval = setInterval(() => {
      const cfg = { normal: { x:[0.01,0.06], y:[0.01,0.05], z:[0.02,0.07] }, mild: { x:[0.10,0.28], y:[0.08,0.22], z:[0.12,0.30] }, strong: { x:[0.50,1.10], y:[0.45,0.95], z:[0.55,1.20] } }[simMode.current];
      const x = rand(cfg.x[0], cfg.x[1]);
      const y = rand(cfg.y[0], cfg.y[1]);
      const z = rand(cfg.z[0], cfg.z[1]);
      const intensity  = getIntensity(x, y, z);
      const newStatus  = getStatus(intensity);
      const ts         = nowStr();

      setLatest({ x, y, z });
      setLastUpdated(ts);
      setChartData((prev) => [...prev, { time: ts, x: +x.toFixed(3), y: +y.toFixed(3), z: +z.toFixed(3) }].slice(-40));

      setStatus((prev) => {
        if (newStatus !== prev) {
          setAlertTs(ts);
          setEventLog((log) => [{
            time: ts,
            msg: newStatus === "strong" ? "Strong vibration — evacuate!" : newStatus === "mild" ? "Mild vibration detected" : "Vibration returned to normal",
            status: newStatus,
          }, ...log].slice(0, 8));
          if (newStatus === "strong") playBeep();
        }
        return newStatus;
      });
    }, 1000);

    const uptimeInterval = setInterval(() => setUptime((u) => u + 1), 1000);

    function handleClick(e) {
      if (exportRef.current && !exportRef.current.contains(e.target)) setShowExport(false);
    }
    document.addEventListener("mousedown", handleClick);

    return () => { clearInterval(sensorInterval); clearInterval(uptimeInterval); document.removeEventListener("mousedown", handleClick); };
  }, []);

  const intensity   = getIntensity(latest.x, latest.y, latest.z);
  const accentColor = { normal: "#16a34a", mild: "#d97706", strong: "#dc2626" }[status];
  const statusLabel = { normal: "Normal", mild: "Mild Shake", strong: "Strong Shake" }[status];

  return (
    <div className="dashboard">

      {status !== "normal" && (
        <div className={`alert-banner alert-banner--${status}`}>
          <span className="alert-banner__icon">
            {status === "strong" ? "🚨" : "⚠️"}
          </span>
          <div>
            <strong>{status === "strong" ? "STRONG VIBRATION DETECTED — Evacuate immediately!" : "Mild vibration detected — Stay alert"}</strong>
            <span className="alert-banner__ts"> · {alertTs}</span>
          </div>
          <span className="alert-banner__buzzer">Buzzer: {status === "strong" ? "ON" : "OFF"}</span>
        </div>
      )}

      <div className="stat-row">
        <StatCard icon={<IconSignal/>}   label="Device Status" value="Online"                    sub="NBSC-SA-001 · Node A"  accent="#2563eb" />
        <StatCard icon={<IconActivity/>} label="Intensity"     value={`${intensity.toFixed(3)}g`} sub="total acceleration"   accent={accentColor} />
        <StatCard icon={<IconShield/>}   label="System Status" value={statusLabel}                sub="current state"         accent={accentColor} />
        <StatCard icon={<IconClock/>}    label="Last Updated"  value={lastUpdated}                sub="auto every 1s"         accent="#7c3aed" />
        <StatCard icon={<IconTimer/>}    label="Uptime"        value={fmtUptime(uptime)}          sub="since boot"            accent="#0891b2" />
      </div>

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
                <button onClick={() => { exportCSV(chartData); setShowExport(false); }}>
                  <IconFile /> Export as CSV
                </button>
                <button onClick={() => { exportJSON(chartData); setShowExport(false); }}>
                  <IconFile /> Export as JSON
                </button>
              </div>
            )}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData} margin={{ top: 8, right: 16, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#cbd5e1" />
            <XAxis dataKey="time" tick={false} stroke="#94a3b8" />
            <YAxis tick={{ fontSize: 11, fill: "#4b5563" }} stroke="#94a3b8" />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
            <Line type="monotone" dataKey="x" stroke="#3b82f6" dot={false} strokeWidth={2}   name="X-axis" activeDot={{ r: 4 }} />
            <Line type="monotone" dataKey="y" stroke="#10b981" dot={false} strokeWidth={2}   name="Y-axis" activeDot={{ r: 4 }} />
            <Line type="monotone" dataKey="z" stroke="#f59e0b" dot={false} strokeWidth={2}   name="Z-axis" activeDot={{ r: 4 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="dash-bot">

        <div className="panel">
          <h3 className="panel__title">Sensor Readings</h3>
          <div className="raw-grid">
            {[["X", latest.x, "#3b82f6"], ["Y", latest.y, "#10b981"], ["Z", latest.z, "#f59e0b"]].map(([ax, val, col]) => (
              <div key={ax} className="raw-card" style={{ borderTop: `3px solid ${col}` }}>
                <div className="raw-card__axis">{ax}-axis</div>
                <div className="raw-card__val">{val.toFixed(3)}</div>
                <div className="raw-card__unit">m/s²</div>
              </div>
            ))}
          </div>
          <div className={`intensity-row intensity-row--${status}`}>
            <div className="intensity-row__dot">
              {status === "normal" ? <IconCheck/> : status === "mild" ? <IconWarn/> : <IconDanger/>}
            </div>
            <div>
              <div className="intensity-row__label">{ { normal: "Normal — no vibration", mild: "Mild shake detected", strong: "Strong shake — possible earthquake!" }[status] }</div>
              <div className="intensity-row__sub">{intensity.toFixed(3)} g total acceleration</div>
            </div>
          </div>
        </div>

        <div className="panel">
          <h3 className="panel__title">Recent Seismic Events</h3>
          <table className="event-table">
            <thead><tr><th>Time</th><th>Event</th><th>Status</th></tr></thead>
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
        </div>

        <div className="panel">
          <h3 className="panel__title">Device</h3>
          <div className="device-block">
            <div className="device-block__header">
              <div className="device-block__icon"><IconMonitor /></div>
              <div>
                <div className="device-block__name">Sensor Node A</div>
                <div className="device-block__id">NBSC-SA-001</div>
              </div>
              <span className="device-block__status"><span className="device-block__dot" />Online</span>
            </div>
            <div className="device-block__meta">
              <div><span>Location</span><strong>Main Building</strong></div>
              <div><span>Room</span><strong>Room 101</strong></div>
              <div><span>Uptime</span><strong>{fmtUptime(uptime)}</strong></div>
              <div><span>Battery</span><strong>87%</strong></div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}

// ── Icons ─────────────────────────────────────────────────────
const IC = (d) => <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;
function IconSignal()    { return IC(<><line x1="1" y1="6" x2="1" y2="18"/><line x1="6" y1="3" x2="6" y2="21"/><line x1="11" y1="8" x2="11" y2="16"/><line x1="16" y1="5" x2="16" y2="19"/><line x1="21" y1="10" x2="21" y2="14"/></>); }
function IconActivity()  { return IC(<><polyline points="22,12 18,12 15,21 9,3 6,12 2,12"/></>); }
function IconShield()    { return IC(<><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></>); }
function IconClock()     { return IC(<><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></>); }
function IconTimer()     { return IC(<><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></>); }
function IconDownload()  { return IC(<><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></>); }
function IconFile()      { return IC(<><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/></>); }
function IconCheck()     { return IC(<polyline points="20,6 9,17 4,12"/>); }
function IconWarn()      { return IC(<><line x1="12" y1="8" x2="12" y2="13"/><circle cx="12" cy="17" r="1" fill="currentColor"/></>); }
function IconDanger()    { return IC(<><polygon points="12,2 22,20 2,20"/><line x1="12" y1="9" x2="12" y2="14"/><circle cx="12" cy="17.5" r="1" fill="currentColor"/></>); }
function IconMonitor()   { return IC(<><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></>); }