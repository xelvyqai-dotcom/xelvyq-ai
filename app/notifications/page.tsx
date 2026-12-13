"use client";

import "./notifications.css";

import { useEffect, useState } from "react";
import { ArrowLeft, Bell, Check, ShieldCheck, Sparkles, UserRound, Save } from "lucide-react";

type Preferences = { product: boolean; security: boolean; account: boolean; tips: boolean };
const defaults: Preferences = { product: true, security: true, account: true, tips: false };
const storageKey = "xelvyq-notification-preferences-v1";

export default function NotificationCenterPage() {
  const [preferences, setPreferences] = useState<Preferences>(defaults);
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const value = JSON.parse(raw);
        setPreferences({
          product: value.product !== false,
          security: value.security !== false,
          account: value.account !== false,
          tips: value.tips === true,
        });
      }
    } catch { /* Keep safe defaults if local preferences cannot be read. */ }
    setLoaded(true);
  }, []);

  function toggle(key: keyof Preferences) {
    setPreferences(current => ({ ...current, [key]: !current[key] }));
    setSaved(false);
  }

  function save() {
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(preferences));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }

  const rows: { key: keyof Preferences; title: string; description: string; icon: typeof Bell }[] = [
    { key: "product", title: "Product updates", description: "New XELVYQ features and important platform changes.", icon: Sparkles },
    { key: "security", title: "Security alerts", description: "Important account protection and security notices.", icon: ShieldCheck },
    { key: "account", title: "Account activity", description: "Sign-in, verification and account-related updates.", icon: UserRound },
    { key: "tips", title: "Tips and inspiration", description: "Occasional ideas to help you get more from XELVYQ AI.", icon: Bell },
  ];

  return (
    <main className="notification-page">
      <header className="notification-top"><a href="/workspace"><ArrowLeft size={16}/> Workspace</a><span><Bell size={17}/> XELVYQ / NOTIFICATIONS</span></header>
      <section className="notification-hero">
        <span className="notification-kicker">YOUR UPDATES, YOUR CONTROL</span>
        <div className="notification-orb"><Bell size={27}/></div>
        <h1>Notification <em>Center</em></h1>
        <p>Choose the updates you want to receive from XELVYQ AI. No forced pop-ups.</p>
      </section>
      <section className="notification-inbox">
        <div className="notification-section-head"><div><span className="notification-kicker">INBOX</span><h2>Your notifications</h2></div><span className="notification-empty-label">ALL CAUGHT UP</span></div>
        <div className="notification-empty"><div className="notification-empty-icon"><Check size={21}/></div><strong>You’re all caught up.</strong><p>When notification events are connected to your account, important updates will appear here.</p></div>
      </section>
      <section className="notification-settings">
        <div className="notification-section-head"><div><span className="notification-kicker">PREFERENCES</span><h2>Manage your alerts</h2></div></div>
        {rows.map(({ key, title, description, icon: Icon }) => <div className="notification-pref" key={key}><div className="notification-pref-icon"><Icon size={18}/></div><div className="notification-pref-copy"><strong>{title}</strong><p>{description}</p></div><button type="button" role="switch" aria-checked={preferences[key]} aria-label={title} className={preferences[key] ? "notification-switch on" : "notification-switch"} onClick={() => toggle(key)} disabled={!loaded}><span/></button></div>)}
        <div className="notification-save-row"><p>Preferences are currently saved on this device only.</p><button type="button" className="notification-save" onClick={save} disabled={!loaded}><Save size={15}/> Save preferences</button></div>
        {saved && <p className="notification-saved" role="status"><Check size={15}/> Preferences saved on this device.</p>}
      </section>
      <p className="notification-note">Notification delivery is not yet connected to email, push notifications or a cross-device account inbox. This page currently stores your preferences in this browser; it does not claim that alerts are being delivered.</p>
    </main>
  );
}
