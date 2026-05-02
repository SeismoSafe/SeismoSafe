import { useState } from "react";

const VALID_USERS = [
  { username: "admin", password: "nbsc2025", role: "Admin" },
  { username: "staff", password: "nbsc1234", role: "Staff" },
];

export default function useAuth() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("user");
    return saved ? JSON.parse(saved) : null;
  });

  const [activityLog, setActivityLog] = useState([]);

  function timestamp() {
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }

  function login(username) {
    const found = VALID_USERS.find((u) => u.username === username);
    const role  = found?.role ?? "Staff";
    const userData = { username, role };

    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);

    setActivityLog((prev) => [
      { time: timestamp(), event: `${username} logged in`, type: "in" },
      ...prev,
    ]);
  }

  function logout() {
    setActivityLog((prev) => [
      { time: timestamp(), event: `${user?.username ?? "user"} logged out`, type: "out" },
      ...prev,
    ]);

    localStorage.removeItem("user");
    setUser(null);
  }

  return { user, login, logout, activityLog };
}