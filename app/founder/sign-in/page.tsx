"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";

export default function FounderSignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [denied, setDenied] = useState(false);

  async function verifyFounder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || denied) return;
    setBusy(true);
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        if (nextAttempts >= 3) setDenied(true);
        return;
      }

      // Server middleware independently verifies the founder allowlist and MFA.
      router.replace("/founder/portal");
      router.refresh();
    } catch {
      const nextAttempts = failedAttempts + 1;
      setFailedAttempts(nextAttempts);
      if (nextAttempts >= 3) setDenied(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: 24, background: "radial-gradient(circle at 50% 0%, #3b1717 0%, #100d12 48%, #07070a 100%)", color: "#f8f7ff", fontFamily: "Arial, sans-serif" }}>
      <section style={{ width: "min(100%, 520px)", padding: "clamp(26px, 6vw, 42px)", border: denied ? "2px solid #ef4444" : "1px solid #51427b", borderRadius: 22, background: "rgba(17,17,29,.97)", boxShadow: "0 24px 80px rgba(0,0,0,.55)" }}>
        {denied ? (
          <div role="alert" aria-live="assertive" style={{ textAlign: "center" }}>
            <div aria-hidden="true" style={{ fontSize: 64, color: "#f87171" }}>⚠</div>
            <p style={{ color: "#fca5a5", fontSize: 12, fontWeight: 900, letterSpacing: ".2em" }}>XELVYQ AI · SECURITY ALERT</p>
            <h1 style={{ color: "#fff", fontSize: "clamp(30px, 7vw, 46px)", lineHeight: 1.08, margin: "12px 0 18px" }}>ACCESS DENIED</h1>
            <h2 style={{ color: "#fecaca", fontSize: 18, letterSpacing: ".08em" }}>UNAUTHORIZED ACCESS / TRESPASSING</h2>
            <p style={{ color: "#e5e7eb", fontSize: 15, lineHeight: 1.8 }}>Three consecutive sign-in attempts could not be verified. Access to this restricted Founder Portal sign-in page is now blocked.</p>
            <p style={{ color: "#fca5a5", fontSize: 14, lineHeight: 1.8, fontWeight: 800 }}>This area is reserved exclusively for the verified, authorized founder account. Do not attempt to bypass authentication or access controls. No private founder information has been displayed.</p>
            <a href="/" style={{ display: "inline-flex", alignItems: "center", justifyContent: "center", minHeight: 48, padding: "0 24px", borderRadius: 999, background: "#fff", color: "#111", textDecoration: "none", fontWeight: 900, marginTop: 12 }}>Leave restricted area</a>
          </div>
        ) : (
          <>
            <p style={{ color: "#bba4ff", fontSize: 11, fontWeight: 800, letterSpacing: ".2em", margin: "0 0 14px" }}>XELVYQ AI · RESTRICTED ACCESS</p>
            <h1 style={{ fontSize: 30, lineHeight: 1.15, margin: "0 0 12px" }}>Founder identity verification</h1>
            <p style={{ color: "#c5c5d4", fontSize: 14, lineHeight: 1.7, margin: "0 0 24px" }}>Sign in using the existing, verified founder account. The server separately checks founder authorization and mandatory multi-factor authentication before opening the portal.</p>
            <form onSubmit={verifyFounder}>
              <label htmlFor="founder-email" style={{ display: "block", color: "#c9c4dc", fontSize: 11, fontWeight: 800, letterSpacing: ".12em", marginBottom: 8 }}>FOUNDER ACCOUNT EMAIL</label>
              <input id="founder-email" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} style={{ boxSizing: "border-box", width: "100%", padding: 14, borderRadius: 10, border: "1px solid #3d3a52", background: "#0b0b13", color: "#fff", marginBottom: 18, outlineColor: "#bba4ff" }} />
              <label htmlFor="founder-password" style={{ display: "block", color: "#c9c4dc", fontSize: 11, fontWeight: 800, letterSpacing: ".12em", marginBottom: 8 }}>PASSWORD</label>
              <input id="founder-password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} style={{ boxSizing: "border-box", width: "100%", padding: 14, borderRadius: 10, border: "1px solid #3d3a52", background: "#0b0b13", color: "#fff", marginBottom: 18, outlineColor: "#bba4ff" }} />
              <button type="submit" disabled={busy} style={{ width: "100%", minHeight: 50, border: 0, borderRadius: 10, background: busy ? "#74658f" : "#bba4ff", color: "#160f25", fontWeight: 900, cursor: busy ? "wait" : "pointer" }}>{busy ? "Verifying account…" : "Verify founder identity"}</button>
            </form>
            {failedAttempts > 0 && <p role="status" style={{ color: "#fca5a5", fontSize: 13, marginTop: 14 }}>Attempt {failedAttempts} of 3 could not be verified. The security warning will appear after the third failed attempt.</p>}
            <p style={{ color: "#9b9bad", fontSize: 12, lineHeight: 1.7, margin: "22px 0 0" }}>No public registration is available. Signing in alone does not grant founder access; the server checks authorization separately.</p>
            <a href="/founder-portal-warning" style={{ display: "inline-block", marginTop: 18, color: "#c9b9ff", fontSize: 13 }}>← Back to security warning</a>
          </>
        )}
      </section>
    </main>
  );
}
