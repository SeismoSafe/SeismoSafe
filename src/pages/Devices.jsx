import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import "./Devices.css";

const DEVICE_ID = "NBSC-SA-001";

function batteryColor(pct) {
  if (pct > 50) return "#16a34a";
  if (pct > 20) return "#d97706";
  return "#dc2626";
}
function batteryFill(pct) {
  if (pct > 50) return "#22c55e";
  if (pct > 20) return "#f59e0b";
  return "#ef4444";
}
function batteryLabel(pct) {
  if (pct > 50) return "Good — no action needed";
  if (pct > 20) return "Moderate — consider charging soon";
  return "Low — charge immediately";
}
function formatDate(iso) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString();
}

// Module-level query — never recreated, no deps issue
async function loadDevice() {
  const { data, error } = await supabase
    .from("devices")
    .select("*")
    .eq("device_id", DEVICE_ID)
    .single();

  if (error) throw error;
  return data;
}

export default function Devices() {
  const [device,  setDevice]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  // Refresh button handler
  async function fetchDevice() {
    setLoading(true);
    setError(null);
    try {
      const data = await loadDevice();
      setDevice(data);
    } catch (err) {
      // Log the actual Supabase error so you can see what's wrong in the console
      console.error("Device fetch error:", err.message);
      setError("Failed to load device information.");
    } finally {
      setLoading(false);
    }
  }

  // Mount: initial fetch + realtime subscription
  useEffect(() => {
    let active = true;

    async function init() {
      setLoading(true);
      setError(null);
      try {
        const data = await loadDevice();
        if (active) setDevice(data);
      } catch (err) {
        console.error("Device fetch error:", err.message);
        if (active) setError("Failed to load device information.");
      } finally {
        if (active) setLoading(false);
      }
    }

    init();

    const channel = supabase
      .channel("devices_changes")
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

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  if (loading) return (
    <div className="devices-loading">
      <div className="spinner" />
      <span>Loading device info...</span>
    </div>
  );

  if (error) return (
    <div className="devices-error">
      <p>{error}</p>
      <p style={{ fontSize: "0.8rem", opacity: 0.7 }}>Check the browser console for details.</p>
      <button onClick={fetchDevice} style={{ marginTop: "8px" }}>Retry</button>
    </div>
  );

  if (!device) return (
    <div className="devices-error">No device found for ID: {DEVICE_ID}</div>
  );

  const battery = device.battery ?? null;

  return (
    <div className="devices-page">

      <div className="devices-header">
        <div>
          <h2 className="devices-header__title">Sensor Device</h2>
          <p className="devices-header__sub">Monitoring Node A — NBSC Seismo-Safe System</p>
        </div>
        <button className="refresh-btn" onClick={fetchDevice} title="Refresh">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
               strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10"/>
            <polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
          </svg>
          Refresh
        </button>
      </div>

      <div className="device-main">

        <div className="dcard dcard--status">
          <div className="dcard__icon-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
                 strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2"/>
              <line x1="8" y1="21" x2="16" y2="21"/>
              <line x1="12" y1="17" x2="12" y2="21"/>
            </svg>
          </div>
          <div className="dcard__body">
            <div className="dcard__name">{device.name ?? "—"}</div>
            <div className="dcard__id">{device.device_id}</div>
            <div className={`dcard__status ${device.online ? "dcard__status--on" : "dcard__status--off"}`}>
              <span className="dcard__dot" />
              {device.online ? "Online" : "Offline"}
            </div>
          </div>
        </div>

        <div className="device-info">
          {[
            { label: "Location",   value: device.location ?? "—"                 },
            { label: "Room",       value: device.room     ?? "—"                 },
            { label: "Firmware",   value: device.firmware ?? "—"                 },
            { label: "Battery",    value: battery != null ? `${battery}%` : "—" },
            { label: "Registered", value: formatDate(device.created_at)          },
          ].map((row) => (
            <div key={row.label} className="info-row">
              <span className="info-row__label">{row.label}</span>
              <span className="info-row__value">{row.value}</span>
            </div>
          ))}
        </div>

        {battery != null && (
          <div className="battery-card">
            <div className="battery-card__label">Battery Level</div>
            <div className="battery-card__pct" style={{ color: batteryColor(battery) }}>
              {battery}%
            </div>
            <div className="battery-track">
              <div
                className="battery-fill"
                style={{ width: `${battery}%`, background: batteryFill(battery) }}
              />
            </div>
            <div className="battery-card__sub">{batteryLabel(battery)}</div>
          </div>
        )}
      </div>

      <div className="conn-panel">
        <h3 className="conn-panel__title">Connection Info</h3>
        <div className="conn-grid">
          {[
            { label: "Protocol",  value: "MQTT / WebSocket"                                   },
            { label: "Broker",    value: import.meta.env.VITE_MQTT_BROKER ?? "localhost:1883" },
            { label: "Topic",     value: "nbsc/seismo/node-a"                                 },
            { label: "Data Rate", value: "1 sample/second"                                    },
          ].map((r) => (
            <div key={r.label} className="conn-row">
              <span className="conn-row__label">{r.label}</span>
              <code className="conn-row__val">{r.value}</code>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}