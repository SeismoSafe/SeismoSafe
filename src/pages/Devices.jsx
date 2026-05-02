import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";
import "./Devices.css";

export default function Devices() {
  const [device,  setDevice]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(null);

  useEffect(() => {
    fetchDevice();

    // Real-time updates for device status changes
    const channel = supabase
      .channel("devices_changes")
      .on("postgres_changes", {
        event:  "UPDATE",
        schema: "public",
        table:  "devices",
        filter: "device_id=eq.NBSC-SA-001",
      }, (payload) => {
        setDevice(payload.new);
      })
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  async function fetchDevice() {
    setLoading(true);
    setError(null);

    const { data, error } = await supabase
      .from("devices")
      .select("*")
      .eq("device_id", "NBSC-SA-001")
      .single();

    if (error) {
      setError("Failed to load device information.");
    } else {
      setDevice(data);
    }

    setLoading(false);
  }

  if (loading) return (
    <div className="devices-loading">
      <div className="spinner" />
      <span>Loading device info...</span>
    </div>
  );

  if (error) return (
    <div className="devices-error">{error}</div>
  );

  if (!device) return (
    <div className="devices-error">No device found.</div>
  );

  return (
    <div className="devices-page">
      <div className="devices-header">
        <div>
          <h2 className="devices-header__title">Sensor Device</h2>
          <p className="devices-header__sub">Monitoring Node A — NBSC Seismo-Safe System</p>
        </div>
        <button className="refresh-btn" onClick={fetchDevice} title="Refresh">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/>
            <path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/>
          </svg>
          Refresh
        </button>
      </div>

      <div className="device-main">

        {/* Status card */}
        <div className="dcard dcard--status">
          <div className="dcard__icon-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="3" width="20" height="14" rx="2"/>
              <line x1="8" y1="21" x2="16" y2="21"/>
              <line x1="12" y1="17" x2="12" y2="21"/>
            </svg>
          </div>
          <div className="dcard__body">
            <div className="dcard__name">{device.name}</div>
            <div className="dcard__id">{device.device_id}</div>
            <div className={`dcard__status ${device.online ? "dcard__status--on" : "dcard__status--off"}`}>
              <span className="dcard__dot" />
              {device.online ? "Online" : "Offline"}
            </div>
          </div>
        </div>

        {/* Info grid */}
        <div className="device-info">
          {[
            { label: "Location", value: device.location ?? "—" },
            { label: "Room",     value: device.room     ?? "—" },
            { label: "Firmware", value: device.firmware ?? "—" },
            { label: "Battery",  value: device.battery != null ? `${device.battery}%` : "—" },
          ].map((row) => (
            <div key={row.label} className="info-row">
              <span className="info-row__label">{row.label}</span>
              <span className="info-row__value">{row.value}</span>
            </div>
          ))}
        </div>

        {/* Battery card */}
        {device.battery != null && (
          <div className="battery-card">
            <div className="battery-card__label">Battery Level</div>
            <div className="battery-card__pct" style={{
              color: device.battery > 50 ? "#16a34a" : device.battery > 20 ? "#d97706" : "#dc2626"
            }}>
              {device.battery}%
            </div>
            <div className="battery-track">
              <div className="battery-fill" style={{
                width: `${device.battery}%`,
                background: device.battery > 50 ? "#22c55e" : device.battery > 20 ? "#f59e0b" : "#ef4444",
              }} />
            </div>
            <div className="battery-card__sub">
              {device.battery > 50 ? "Good — no action needed" :
               device.battery > 20 ? "Moderate — consider charging soon" :
               "Low — charge immediately"}
            </div>
          </div>
        )}
      </div>

      {/* Connection info */}
      <div className="conn-panel">
        <h3 className="conn-panel__title">Connection Info</h3>
        <div className="conn-grid">
          {[
            { label: "Protocol",  value: "MQTT / WebSocket"    },
            { label: "Broker",    value: "localhost:1883"       },
            { label: "Topic",     value: "nbsc/seismo/node-a"  },
            { label: "Data Rate", value: "1 sample/second"     },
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