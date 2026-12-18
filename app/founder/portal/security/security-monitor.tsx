"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type EventRow = { id: string; source: string; event_type: string; severity: string; summary: string; host?: string | null; path?: string | null; status_code?: number | null; occurred_at: string; created_at: string };
const styles: Record<string, React.CSSProperties> = {
  critical: { color: "#ff8c8c", borderColor: "#a52f42", background: "#35151e" },
  high: { color: "#ffc18a", borderColor: "#87512d", background: "#2b2018" },
  warning: { color: "#e9d38c", borderColor: "#75622e", background: "#282415" },
  info: { color: "#a9b4c9", borderColor: "#394154", background: "#171d29" },
};

export default function SecurityMonitor() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [status, setStatus] = useState("Connecting to security event store…");
  const [notifications, setNotifications] = useState(false);
  const [lastChecked, setLastChecked] = useState("");
  const seen = useRef(new Set<string>());
  const audio = useRef<AudioContext | null>(null);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/security/events", { cache: "no-store" });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Could not read security events.");
      const rows: EventRow[] = payload.events || [];
      const newCritical = rows.filter(row => row.severity === "critical" && !seen.current.has(row.id));
      rows.forEach(row => seen.current.add(row.id));
      setEvents(rows);
      setLastChecked(new Date().toLocaleTimeString());
      setStatus("Connected · polling every 15 seconds");
      if (notifications && newCritical.length && "Notification" in window && Notification.permission === "granted") {
        newCritical.forEach(row => new Notification("XELVYQ AI · Critical security alert", { body: row.summary, tag: row.id }));
      }
    } catch (error) {
      setStatus(error instanceof Error ? error.message : "Monitoring connection failed");
    }
  }, [notifications]);

  useEffect(() => { refresh(); const timer = window.setInterval(refresh, 15000); return () => window.clearInterval(timer); }, [refresh]);

  async function enableNotifications() {
    if (!("Notification" in window)) { setStatus("This browser does not support notifications."); return; }
    const permission = await Notification.requestPermission();
    setNotifications(permission === "granted");
    setStatus(permission === "granted" ? "Notifications enabled while this page is active." : "Notification permission was not granted.");
  }

  async function soundCheck() {
    try {
      const Context = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = audio.current || new Context();
      audio.current = ctx;
      await ctx.resume();
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();
      oscillator.type = "sawtooth";
      oscillator.frequency.setValueAtTime(740, ctx.currentTime);
      oscillator.frequency.setValueAtTime(980, ctx.currentTime + 0.22);
      gain.gain.value = 0.06;
      oscillator.connect(gain); gain.connect(ctx.destination);
      oscillator.start(); oscillator.stop(ctx.currentTime + 1.2);
    } catch { setStatus("Sound check unavailable. Check device audio permissions."); }
  }

  const critical = events.filter(e => e.severity === "critical").length;
  const high = events.filter(e => e.severity === "high").length;
  return <main style={{ minHeight: "100vh", background: "#080910", color: "#f7f7fb", padding: "clamp(20px,4vw,48px)", fontFamily: "Arial,sans-serif" }}>
    <div style={{ maxWidth: 1050, margin: "0 auto" }}>
      <a href="/founder/portal" style={{ color: "#bba4ff", textDecoration: "none" }}>← Founder Portal</a>
      <header style={{ margin: "26px 0" }}>
        <p style={{ color: "#ff9b9b", letterSpacing: ".18em", fontSize: 11, fontWeight: 800 }}>XELVYQ SECURITY OPERATIONS</p>
        <h1 style={{ fontSize: "clamp(32px,5vw,48px)", margin: "8px 0" }}>Live Security Monitor</h1>
        <p style={{ color: "#b6b7c8", lineHeight: 1.7 }}>Platform security events only. Customer prompts, chats, files and voice content are never collected here.</p>
      </header>
      <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 12, marginBottom: 18 }}>
        {[["Critical",critical],["High",high],["Events retained",events.length]].map(([label,value]) => <div key={label} style={{ padding: 18, border: "1px solid #303044", borderRadius: 14, background: "#11121d" }}><div style={{ color: "#a7a8ba", fontSize: 13 }}>{label}</div><strong style={{ display: "block", fontSize: 32, marginTop: 8 }}>{value}</strong></div>)}
      </section>
      <section style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", padding: 16, border: "1px solid #35334b", borderRadius: 14, background: "#121321", marginBottom: 18 }}>
        <span style={{ color: "#9fe0bd", fontSize: 13 }}>● {status}</span><span style={{ color: "#85869a", fontSize: 12 }}>Last checked: {lastChecked || "—"}</span>
        <button onClick={refresh} style={buttonStyle}>Refresh now</button>
        <button onClick={enableNotifications} style={buttonStyle}>Enable browser alerts</button>
        <button onClick={soundCheck} style={buttonStyle}>Test device sound</button>
      </section>
      <section style={{ padding: 16, border: "1px solid #70404a", borderRadius: 14, background: "#21141b", marginBottom: 20 }}>
        <strong style={{ color: "#ffaaaa" }}>Phone alert limitation</strong>
        <p style={{ color: "#d0c2c8", lineHeight: 1.65, marginBottom: 0, fontSize: 13 }}>Browser alerts and sound work while this page is open and permitted. Background iPhone push requires a Home Screen web app, push subscription, service worker and server-side push credentials; it cannot bypass Silent or Focus mode.</p>
      </section>
      <h2 style={{ fontSize: 21 }}>Recent security incidents</h2>
      {!events.length ? <div style={{ padding: 22, border: "1px solid #303044", borderRadius: 14, color: "#a7a8ba", background: "#11121d" }}>No matching security events have been received yet. Connect the Vercel Log Drain using the ingest endpoint and token shown in the deployment setup notes.</div> : <div style={{ display: "grid", gap: 10 }}>{events.map(event => <article key={event.id} style={{ padding: 16, border: "1px solid #303044", borderRadius: 13, background: "#11121d" }}>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}><span style={{ ...(styles[event.severity] || styles.info), border: "1px solid", borderRadius: 99, padding: "4px 9px", fontSize: 11, fontWeight: 800, textTransform: "uppercase" }}>{event.severity}</span><span style={{ color: "#8f91a5", fontSize: 12 }}>{event.source} · {event.event_type}</span><time style={{ marginLeft: "auto", color: "#8f91a5", fontSize: 12 }}>{new Date(event.occurred_at).toLocaleString()}</time></div>
        <p style={{ margin: "12px 0 5px", lineHeight: 1.55 }}>{event.summary}</p><small style={{ color: "#9294a8" }}>{[event.host,event.path,event.status_code ? `HTTP ${event.status_code}` : ""].filter(Boolean).join(" · ")}</small>
      </article>)}</div>}
      <p style={{ color: "#74768a", fontSize: 12, lineHeight: 1.6, marginTop: 24 }}>Detection status is only as complete as the event sources connected to this collector. An empty feed does not prove the platform is attack-free.</p>
    </div>
  </main>;
}

const buttonStyle: React.CSSProperties = { background: "#29253e", color: "#e8e2ff", border: "1px solid #514a72", borderRadius: 9, padding: "9px 12px", fontWeight: 700, cursor: "pointer" };
