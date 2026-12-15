"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";
import "../studio/studio.css";

export default function ResetPasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [ready, setReady] = useState(false);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setReady(Boolean(data.session));
        setChecking(false);
      }
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setReady(Boolean(session));
        setChecking(false);
      }
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  async function updatePassword(event: FormEvent) {
    event.preventDefault();
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setBusy(true); setError(""); setMessage("");
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw updateError;
      setMessage("Your password has been updated. You can now continue to XELVYQ AI.");
      window.setTimeout(() => router.replace("/projects"), 1200);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not update your password. Request a new reset link and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="studio-shell" style={{ minHeight: "100vh", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <section className="studio-form-panel" style={{ width: "100%", maxWidth: 430 }}>
        <Link href="/" className="studio-brand" style={{ paddingBottom: 20 }}><span className="studio-mark">X</span><span>XELVYQ <b>AI</b></span></Link>
        <h1 style={{ fontFamily: "Manrope", fontSize: 27, margin: "12px 0" }}>Reset your password.</h1>
        <p style={{ color: "#9298a5", fontSize: 12, lineHeight: 1.6 }}>Choose a new password for your XELVYQ AI account.</p>
        {checking ? <p style={{ color: "#9298a5", fontSize: 12 }} role="status">Verifying your password-reset link…</p> : !ready ? <div>
          <p className="studio-error" role="alert">{new URLSearchParams(typeof window !== "undefined" ? window.location.search : "").get("error") === "expired" ? "This password-reset link has expired or has already been used." : "This password-reset link is invalid or has expired."} Please request a new link from the sign-in page.</p>
          <Link href="/login" style={{ display: "inline-block", color: "#c4adff", fontSize: 12, marginTop: 10 }}>Request a new reset link</Link>
        </div> : <form onSubmit={updatePassword}>
          <label className="studio-label" htmlFor="new-password">NEW PASSWORD</label>
          <input id="new-password" className="studio-input" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} />
          <label className="studio-label" htmlFor="confirm-password">CONFIRM NEW PASSWORD</label>
          <input id="confirm-password" className="studio-input" type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} />
          {error && <p className="studio-error" role="alert">{error}</p>}
          {message && <p style={{ color: "#a8e0c8", fontSize: 12, lineHeight: 1.6 }} role="status">{message}</p>}
          <button className="studio-generate" type="submit" disabled={busy}>{busy ? "Updating…" : "Update password"}</button>
        </form>}
        <Link href="/login" style={{ display: "block", color: "#c4adff", fontSize: 12, marginTop: 18 }}>Back to sign in</Link>
      </section>
    </main>
  );
}
