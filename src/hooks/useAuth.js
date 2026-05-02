import { useState, useEffect } from "react";
import { supabase } from "../lib/supabase";

// ── Helpers ───────────────────────────────────────────────────
function pad(n) { return String(n).padStart(2, "0"); }
function nowStr() {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

// ── useAuth hook ──────────────────────────────────────────────
export default function useAuth() {
  const [user,        setUser]        = useState(null);
  const [loading,     setLoading]     = useState(true); // true while checking session
  const [activityLog, setActivityLog] = useState([]);

  // ── On mount: check if already logged in ──────────────────
  useEffect(() => {
    // Get current session
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Listen for auth state changes (login, logout, token refresh)
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setUser(session?.user ?? null);
        setLoading(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  // ── Login with Supabase Auth ──────────────────────────────
  async function login(email, password) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      // Return the error message so LoginPage can display it
      return { error: error.message };
    }

    // Log to activity_log table in Supabase
    const ts = nowStr();
    await supabase.from("activity_log").insert({
      time:  ts,
      event: `${data.user.email} logged in`,
      type:  "in",
    });

    // Also update local activity log state
    setActivityLog((prev) => [
      { time: ts, event: `${data.user.email} logged in`, type: "in" },
      ...prev,
    ]);

    return { error: null };
  }

  // ── Logout ────────────────────────────────────────────────
  async function logout() {
    const ts    = nowStr();
    const email = user?.email ?? "admin";

    // Log logout to Supabase before signing out
    await supabase.from("activity_log").insert({
      time:  ts,
      event: `${email} logged out`,
      type:  "out",
    });

    setActivityLog((prev) => [
      { time: ts, event: `${email} logged out`, type: "out" },
      ...prev,
    ]);

    await supabase.auth.signOut();
  }

  return { user, loading, login, logout, activityLog };
}