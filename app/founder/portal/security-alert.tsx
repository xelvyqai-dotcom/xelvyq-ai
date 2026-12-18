"use client";

import { useEffect, useState } from "react";

type AlertEvent = { id: string; severity: string; summary: string; occurred_at: string };

export default function FounderSecurityAlert() {
  const [alert, setAlert] = useState<AlertEvent | null>(null);
  useEffect(() => {
    let active = true;
    const check = async () => {
      try {
        const response = await fetch("/api/security/events", { cache: "no-store" });
        if (!response.ok) return;
        const payload = await response.json();
        const event = (payload.events || []).find((item: AlertEvent) => item.severity === "critical" || item.severity === "high");
        if (active) setAlert(event || null);
      } catch { /* Keep the founder portal usable if telemetry is temporarily unavailable. */ }
    };
    check();
    const timer = window.setInterval(check, 15000);
    return () => { active = false; window.clearInterval(timer); };
  }, []);
  if (!alert) return null;
  return <section role="alert" aria-live="assertive" style={{ border: "2px solid #f04452", background: "linear-gradient(110deg,#4a101b,#24101a)", borderRadius: 16, padding: 18, margin: "0 0 24px", boxShadow: "0 0 28px #e11d4833" }}>
    <div style={{ color: "#ffb0b7", fontWeight: 900, letterSpacing: ".12em", fontSize: 12 }}>🚨 XELVYQ AI · SECURITY INCIDENT</div>
    <h2 style={{ color: "#fff", margin: "8px 0", fontSize: 22 }}>Founder attention required</h2>
    <p style={{ color: "#ffe1e4", lineHeight: 1.6, margin: "0 0 12px" }}>{alert.summary}</p>
    <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
      <span style={{ color: "#ffc2c7", fontSize: 12 }}>{alert.severity.toUpperCase()} · {new Date(alert.occurred_at).toLocaleString()}</span>
      <a href="/founder/portal/security" style={{ color: "#fff", fontWeight: 800 }}>Open incident monitor →</a>
    </div>
  </section>;
}
