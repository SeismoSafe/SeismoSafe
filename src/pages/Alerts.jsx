import { useState } from "react";
import "./Alerts.css";

const INITIAL_ALERTS = [
  { id:1, time:"08:15:32", date:"Today",      msg:"Strong vibration detected — evacuate!", level:"strong", buzzer:true  },
  { id:2, time:"08:13:10", date:"Today",      msg:"Mild vibration detected",               level:"mild",   buzzer:false },
  { id:3, time:"08:12:04", date:"Today",      msg:"System started. All nodes online.",     level:"normal", buzzer:false },
  { id:4, time:"17:45:21", date:"Yesterday",  msg:"Strong vibration detected — evacuate!", level:"strong", buzzer:true  },
  { id:5, time:"14:22:08", date:"Yesterday",  msg:"Mild vibration detected",               level:"mild",   buzzer:false },
  { id:6, time:"09:10:55", date:"Yesterday",  msg:"System restarted after power loss.",    level:"normal", buzzer:false },
  { id:7, time:"11:03:44", date:"2 days ago", msg:"Mild vibration detected",               level:"mild",   buzzer:false },
  { id:8, time:"08:00:01", date:"2 days ago", msg:"System started. All nodes online.",     level:"normal", buzzer:false },
];

const FILTERS = ["all", "strong", "mild", "normal"];

  export default function Alerts() {
  const [active, setActive] = useState("all");
  const alerts = INITIAL_ALERTS;

  const filtered = active === "all" ? alerts : alerts.filter((a) => a.level === active);

  const counts = {
    total:  alerts.length,
    strong: alerts.filter((a) => a.level === "strong").length,
    mild:   alerts.filter((a) => a.level === "mild").length,
    normal: alerts.filter((a) => a.level === "normal").length,
  };

  return (
    <div className="alerts-page">
      <div className="summary-row">
        {[
          { label:"Total Events",   val:counts.total,  color:"#2563eb" },
          { label:"Strong Shakes",  val:counts.strong, color:"#dc2626" },
          { label:"Mild Shakes",    val:counts.mild,   color:"#d97706" },
          { label:"Normal Events",  val:counts.normal, color:"#16a34a" },
        ].map((c) => (
          <div className="summary-card" key={c.label}>
            <div className="summary-card__label">{c.label}</div>
            <div className="summary-card__val" style={{ color: c.color }}>{c.val}</div>
          </div>
        ))}
      </div>

      <div className="alerts-card">
        <div className="alerts-toolbar">
          <div className="filter-tabs">
            {FILTERS.map((f) => (
              <button key={f} className={`ftab ftab--${f} ${active === f ? "ftab--active" : ""}`} onClick={() => setActive(f)}>
                {f.charAt(0).toUpperCase() + f.slice(1)}
              </button>
            ))}
          </div>
          <span className="filter-count">{filtered.length} event{filtered.length !== 1 ? "s" : ""}</span>
        </div>

        {filtered.length === 0 ? (
          <div className="alerts-empty">No events found.</div>
        ) : (
          <table className="alerts-table">
            <thead>
              <tr>
                <th style={{width:"12%"}}>Date</th>
                <th style={{width:"12%"}}>Time</th>
                <th style={{width:"46%"}}>Event</th>
                <th style={{width:"16%"}}>Level</th>
                <th style={{width:"14%"}}>Buzzer</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.id} className={`arow arow--${a.level}`}>
                  <td className="td-muted">{a.date}</td>
                  <td className="td-muted">{a.time}</td>
                  <td className="td-msg">{a.msg}</td>
                  <td><span className={`badge badge--${a.level}`}>{a.level.charAt(0).toUpperCase()+a.level.slice(1)}</span></td>
                  <td><span className={`buzzer buzzer--${a.buzzer?"on":"off"}`}>{a.buzzer?"ON":"OFF"}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}