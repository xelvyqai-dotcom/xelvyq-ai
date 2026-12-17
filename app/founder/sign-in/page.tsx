"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";

export default function FounderSignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function verifyFounder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (signInError) throw signInError;

      // The destination is protected by middleware, which independently
      // checks the verified email against XELVYQ_ADMIN_EMAILS on the server.
      router.replace("/founder/portal");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Identity verification failed. Check your credentials and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: 24, background: "radial-gradient(circle at 50% 0%, #241a3d 0%, #0b0b12 48%, #07070a 100%)", color: "#f8f7ff", fontFamily: "Arial, sans-serif" }}>
      <section style={{ width: "min(100%, 460px)", padding: "clamp(26px, 6vw, 42px)", border: "1px solid #51427b", borderRadius: 22, background: "rgba(17,17,29,.96)", boxShadow: "0 24px 80px rgba(0,0,0,.45)" }}>
        <p style={{ color: "#bba4ff", fontSize: 11, fontWeight: 800, letterSpacing: ".2em", margin: "0 0 14px" }}>XELVYQ AI · RESTRICTED ACCESS</p>
        <h1 style={{ fontSize: 30, lineHeight: 1.15, margin: "0 0 12px" }}>Founder identity verification</h1>
        <p style={{ color: "#c5c5d4", fontSize: 14, lineHeight: 1.7, margin: "0 0 24px" }}>Sign in using the existing, verified founder account. Your account email will be checked against the private founder authorization list before the portal opens.</p>
        <form onSubmit={verifyFounder}>
          <label htmlFor="founder-email" style={{ display: "block", color: "#c9c4dc", fontSize: 11, fontWeight: 800, letterSpacing: ".12em", marginBottom: 8 }}>FOUNDER ACCOUNT EMAIL</label>
          <input id="founder-email" type="email" autoComplete="username" required value={email} onChange={event => setEmail(event.target.value)} style={{ boxSizing: "border-box", width: "100%", padding: 14, borderRadius: 10, border: "1px solid #3d3a52", background: "#0b0b13", color: "#fff", marginBottom: 18, outlineColor: "#bba4ff" }} />
          <label htmlFor="founder-password" style={{ display: "block", color: "#c9c4dc", fontSize: 11, fontWeight: 800, letterSpacing: ".12em", marginBottom: 8 }}>PASSWORD</label>
          <input id="founder-password" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} style={{ boxSizing: "border-box", width: "100%", padding: 14, borderRadius: 10, border: "1px solid #3d3a52", background: "#0b0b13", color: "#fff", marginBottom: 18, outlineColor: "#bba4ff" }} />
          {error && <p role="alert" style={{ color: "#fca5a5", fontSize: 13, lineHeight: 1.6, margin: "0 0 16px" }}>Sign-in failed: {error}. Only an email-confirmed account on the founder authorization list can enter.</p>}
          <button type="submit" disabled={busy} style={{ width: "100%", minHeight: 50, border: 0, borderRadius: 10, background: busy ? "#74658f" : "#bba4ff", color: "#160f25", fontWeight: 900, cursor: busy ? "wait" : "pointer" }}>{busy ? "Verifying account…" : "Verify founder identity"}</button>
        </form>
        <p style={{ color: "#9b9bad", fontSize: 12, lineHeight: 1.7, margin: "22px 0 0" }}>No public registration is available here. Signing in does not itself grant founder access. Authorization is checked separately by the server.</p>
        <a href="/founder-portal-warning" style={{ display: "inline-block", marginTop: 18, color: "#c9b9ff", fontSize: 13 }}>← Back to security warning</a>
      </section>
    </main>
  );
}
