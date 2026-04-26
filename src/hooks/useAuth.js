import { useState } from "react";

// ── Hardcoded credentials ─────────────────────────────────────
// Change these to your preferred admin credentials
const VALID_USERS = [
  { username: "admin",   password: "nbsc2025", role: "Admin" },
  { username: "staff",   password: "nbsc1234", role: "Staff" },
];

// ── useAuth hook ──────────────────────────────────────────────
export default function useAuth() {
  const [user, setUser]               = useState(null);
  const [activityLog, setActivityLog] = useState([]);

  // Helper — get current time as HH:MM:SS string
  function timestamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  // Called by LoginPage when credentials match
  function login(username) {
    const found = VALID_USERS.find((u) => u.username === username);
    const role  = found?.role ?? "Staff";

    setUser({ username, role });

    // Add login event to the activity log
    setActivityLog((prev) => [
      { time: timestamp(), event: `${username} logged in`, type: "in" },
      ...prev,
    ]);
  }

  // Called by Sidebar logout button
  function logout() {
    // Log the logout event before clearing the user
    setActivityLog((prev) => [
      { time: timestamp(), event: `${user?.username ?? "user"} logged out`, type: "out" },
      ...prev,
    ]);

    setUser(null);
  }

  return { user, login, logout, activityLog };
}