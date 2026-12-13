"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { ArrowLeft, ShieldCheck, Smartphone, KeyRound, CreditCard, AlertTriangle, CheckCircle2, LogOut, RefreshCw } from "lucide-react";
import styles from "./security.module.css";

type SecurityUser = { email: string; emailVerified: boolean };

export default function SecurityCenterPage() {
  const [user, setUser] = useState<SecurityUser | null>(null);
  const [cardStatus, setCardStatus] = useState<"active" | "revoked" | "unknown">("unknown");
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function loadStatus() {
    setError("");
    try {
      const supabase = createClient();
      const { data: { user: current }, error: authError } = await supabase.auth.getUser();
      if (authError || !current) { setUser(null); return; }
      setUser({ email: current.email || "Email unavailable", emailVerified: Boolean(current.email_confirmed_at) });
      const response = await fetch("/api/identity-card/status", { cache: "no-store" });
      if (response.ok) {
        const result = await response.json();
        setCardStatus(result.status === "active" ? "active" : "revoked");
      } else if (response.status === 404) setCardStatus("revoked");
      else setCardStatus("unknown");
    } catch { setError("Could not load your latest security status."); }
  }

  useEffect(() => { void loadStatus(); }, []);

  async function signOutOtherSessions() {
    if (!window.confirm("Sign out all other active sessions for this account? This device will stay signed in.")) return;
    setBusy("sessions"); setMessage(""); setError("");
    try {
      const response = await fetch("/api/security/sessions", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not sign out other sessions.");
      setMessage(result.message);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update sessions."); }
    finally { setBusy(""); }
  }

  async function updateCard(action: "revoke" | "activate") {
    const prompt = action === "revoke"
      ? "Revoke your public digital membership card? Its public link will stop working."
      : "Reactivate your public digital membership card? Its existing link will work again.";
    if (!window.confirm(prompt)) return;
    setBusy("card"); setMessage(""); setError("");
    try {
      const response = await fetch("/api/identity-card", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update the identity card.");
      setCardStatus(action === "revoke" ? "revoked" : "active");
      setMessage(action === "revoke" ? "Your public identity card has been revoked." : "Your identity card is active again.");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not update the card."); }
    finally { setBusy(""); }
  }

  return (
    <main className={styles.page}>
      <header className={styles.top}><a href="/workspace"><ArrowLeft size={17}/> Workspace</a><span><ShieldCheck size={18}/> XELVYQ SECURITY</span></header>
      <section className={styles.hero}>
        <div className={styles.orb}><ShieldCheck size={34}/></div>
        <p className={styles.kicker}>YOUR ACCOUNT, YOUR CONTROL</p>
        <h1>Security <em>Center</em></h1>
        <p>Review your account protection and manage your digital identity card.</p>
      </section>
      {!user ? <section className={styles.panel}><h2>Sign in required</h2><p>Sign in to review and manage your account security.</p><a className={styles.primary} href="/login">Go to sign in</a></section> : <>
        <section className={styles.panel}>
          <div className={styles.panelHead}><div><span className={styles.kicker}>ACCOUNT PROTECTION</span><h2>Account status</h2></div><span className={styles.live}><i/> CONNECTED</span></div>
          <div className={styles.statusRow}><div className={styles.icon}><CheckCircle2/></div><div><strong>Email verification</strong><p>{user.email}</p></div><span className={user.emailVerified ? styles.good : styles.warn}>{user.emailVerified ? "VERIFIED" : "PENDING"}</span></div>
          <div className={styles.statusRow}><div className={styles.icon}><Smartphone/></div><div><strong>Active sessions</strong><p>End other signed-in sessions while keeping this device connected.</p></div></div>
          <button className={styles.secondary} onClick={signOutOtherSessions} disabled={!!busy}><LogOut size={16}/>{busy === "sessions" ? "Signing out…" : "Sign out other devices"}</button>
          <p className={styles.note}>For privacy, this page does not display a device-by-device session list. This action asks Supabase Auth to revoke other sessions.</p>
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHead}><div><span className={styles.kicker}>DIGITAL IDENTITY</span><h2>Membership card</h2></div><CreditCard size={23}/></div>
          <div className={styles.statusRow}><div className={styles.icon}><ShieldCheck/></div><div><strong>Public card link</strong><p>Control whether your XELVYQ member card can be viewed publicly.</p></div><span className={cardStatus === "active" ? styles.good : styles.warn}>{cardStatus === "active" ? "ACTIVE" : cardStatus === "revoked" ? "REVOKED" : "UNKNOWN"}</span></div>
          <div className={styles.actions}>
            <a className={styles.secondary} href="/identity-card">Open identity card</a>
            {cardStatus === "active" ? <button className={styles.danger} onClick={() => updateCard("revoke")} disabled={!!busy}>{busy === "card" ? "Updating…" : "Revoke public card"}</button> : <button className={styles.primary} onClick={() => updateCard("activate")} disabled={!!busy || !user.emailVerified}>{busy === "card" ? "Updating…" : "Activate card"}</button>}
          </div>
          {!user.emailVerified && <p className={styles.note}>Verify your email before activating a membership card.</p>}
        </section>
        <section className={styles.panel}>
          <div className={styles.panelHead}><div><span className={styles.kicker}>RECOVERY</span><h2>Protect your access</h2></div><KeyRound size={23}/></div>
          <p>Keep your account recovery details private. Store any recovery phrase physically in a secure place. Never share your password, PIN, or recovery phrase with anyone claiming to be support.</p>
          <a className={styles.secondary} href="/identity-card">Review your private vault</a>
        </section>
      </>}
      {message && <p className={styles.success}><CheckCircle2 size={17}/>{message}</p>}
      {error && <p className={styles.error}><AlertTriangle size={17}/>{error}</p>}
      <button className={styles.refresh} onClick={() => void loadStatus()} disabled={!!busy}><RefreshCw size={15}/> Refresh security status</button>
      <p className={styles.disclaimer}>XELVYQ membership identity is account-based and email-verified. It is not government-issued identification or independent legal identity verification.</p>
    </main>
  );
}
