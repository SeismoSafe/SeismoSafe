import { useState, useEffect } from "react";
import "./Devices.css";

// ── Mock device data ──────────────────────────────────────────
// Replace with real API/WebSocket data from your ESP32 later
const INITIAL_DEVICES = [
  {
    id:       "NBSC-SA-001",
    name:     "Sensor Node A",
    location: "Main Building",
    room:     "Room 101",
    online:   true,
    uptime:   "2:14:05",
    battery:  87,
    lastPing: "just now",
  },
  {
    id:       "NBSC-SB-002",
    name:     "Sensor Node B",
    location: "Science Hall",
    room:     "Room 205",
    online:   true,
    uptime:   "2:13:48",
    battery:  64,
    lastPing: "just now",
  },
  {
    id:       "NBSC-SC-003",
    name:     "Sensor Node C",
    location: "Admin Building",
    room:     "Room 102",
    online:   false,
    uptime:   "—",
    battery:  22,
    lastPing: "5 min ago",
  },
  {
    id:       "NBSC-SD-004",
    name:     "Sensor Node D",
    location: "Library",
    room:     "Room 001",
    online:   true,
    uptime:   "1:52:33",
    battery:  91,
    lastPing: "just now",
  },
];

// ── Battery bar ───────────────────────────────────────────────
function BatteryBar({ level }) {
  const color =
    level > 50 ? "battery--high" :
    level > 20 ? "battery--mid"  :
                 "battery--low";
  return (
    <div className="battery-wrap">
      <div className="battery-track">
        <div className={`battery-fill ${color}`} style={{ width: `${level}%` }} />
      </div>
      <span className={`battery-pct ${color}`}>{level}%</span>
    </div>
  );
}

// ── Device card ───────────────────────────────────────────────
function DeviceCard({ device }) {
  return (
    <div className={`device-card ${device.online ? "device-card--online" : "device-card--offline"}`}>

      {/* Card header */}
      <div className="dc-header">
        <div className="dc-icon">
          <MonitorIcon />
        </div>
        <div className="dc-title">
          <div className="dc-name">{device.name}</div>
          <div className="dc-id">{device.id}</div>
        </div>
        <div className={`dc-status ${device.online ? "dc-status--on" : "dc-status--off"}`}>
          <span className={`dc-dot ${device.online ? "dc-dot--on" : "dc-dot--off"}`} />
          {device.online ? "Online" : "Offline"}
        </div>
      </div>

      {/* Divider */}
      <div className="dc-divider" />

      {/* Details grid */}
      <div className="dc-details">
        <div className="dc-detail">
          <span className="dc-detail-label">Location</span>
          <span className="dc-detail-value">{device.location}</span>
        </div>
        <div className="dc-detail">
          <span className="dc-detail-label">Room</span>
          <span className="dc-detail-value">{device.room}</span>
        </div>
        <div className="dc-detail">
          <span className="dc-detail-label">Uptime</span>
          <span className="dc-detail-value">{device.uptime}</span>
        </div>
        <div className="dc-detail">
          <span className="dc-detail-label">Last ping</span>
          <span className="dc-detail-value">{device.lastPing}</span>
        </div>
      </div>

      {/* Battery */}
      <div className="dc-battery">
        <span className="dc-detail-label">Battery</span>
        <BatteryBar level={device.battery} />
      </div>

    </div>
  );
}

// ── Summary strip ─────────────────────────────────────────────
function SummaryStrip({ devices }) {
  const total   = devices.length;
  const online  = devices.filter((d) => d.online).length;
  const offline = total - online;

  return (
    <div className="summary-strip">
      <div className="strip-item">
        <span className="strip-val strip-val--muted">{total}</span>
        <span className="strip-label">Total devices</span>
      </div>
      <div className="strip-divider" />
      <div className="strip-item">
        <span className="strip-val strip-val--green">{online}</span>
        <span className="strip-label">Online</span>
      </div>
      <div className="strip-divider" />
      <div className="strip-item">
        <span className="strip-val strip-val--red">{offline}</span>
        <span className="strip-label">Offline</span>
      </div>
    </div>
  );
}

// ── Monitor icon ──────────────────────────────────────────────
function MonitorIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="3" width="20" height="14" rx="2"/>
      <line x1="8"  y1="21" x2="16" y2="21"/>
      <line x1="12" y1="17" x2="12" y2="21"/>
    </svg>
  );
}

// ── Devices page ──────────────────────────────────────────────
export default function Devices() {
  const [devices]  = useState(INITIAL_DEVICES);
  const [filter,   setFilter]   = useState("all");
  const [lastSync, setLastSync] = useState("just now");

  // Simulate periodic ping refresh every 10 seconds
  // Replace this with a real API call in production
  useEffect(() => {
    const interval = setInterval(() => {
      setLastSync(new Date().toLocaleTimeString("en-US", {
        hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true,
      }));
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const filtered =
    filter === "online"  ? devices.filter((d) => d.online)  :
    filter === "offline" ? devices.filter((d) => !d.online) :
    devices;

  return (
    <div className="devices-page">

      {/* ── Summary strip ── */}
      <SummaryStrip devices={devices} />

      {/* ── Toolbar ── */}
      <div className="devices-toolbar">
        <div className="filter-row">
          {["all", "online", "offline"].map((f) => (
            <button
              key={f}
              className={`filter-btn filter-btn--${f} ${filter === f ? "filter-btn--active" : ""}`}
              onClick={() => setFilter(f)}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>
        <span className="sync-label">Last sync: {lastSync}</span>
      </div>

      {/* ── Device cards grid ── */}
      {filtered.length === 0 ? (
        <div className="devices-empty">No devices found.</div>
      ) : (
        <div className="devices-grid">
          {filtered.map((device) => (
            <DeviceCard key={device.id} device={device} />
          ))}
        </div>
      )}

    </div>
  );
}