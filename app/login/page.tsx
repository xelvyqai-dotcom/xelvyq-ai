"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";
import "../studio/studio.css";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [verificationCode, setVerificationCode] = useState("");
  const [awaitingCode, setAwaitingCode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [canResend, setCanResend] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("mode") === "signup") setMode("signup");
    const auth = params.get("auth");
    if (auth === "verified") {
      setMessage("Your email is verified. You can now sign in.");
      setMode("signin");
    } else if (auth === "failed") {
      setError("That verification link could not be used. It may have expired. Request a new email below.");
      setCanResend(true);
      setMode("signin");
    } else if (auth === "config-error") {
      setError("Email verification is temporarily unavailable because authentication is not configured correctly. Please contact support.");
    }
  }, []);

  async function signInWithProvider(provider: "google" | "apple") {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const next = new URLSearchParams(window.location.search).get("next");
      const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/projects";
      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider,
        options: { redirectTo: window.location.origin + "/auth/callback?next=" + encodeURIComponent(safeNext) },
      });
      if (oauthError) throw oauthError;
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : `${provider === "apple" ? "Apple" : "Google"} sign-in could not be started. Please try again.`);
      setBusy(false);
    }
  }

  async function sendPasswordReset() {
    if (!email.trim()) {
      setError("Enter the email address linked to your XELVYQ AI account first.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin + "/auth/callback?next=/reset-password",
      });
      if (resetError) throw resetError;
      setMessage("If an account exists for this email, a password-reset link has been sent. Check your inbox and spam folder.");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not send the password-reset email. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function resendVerification() {
    if (!email.trim()) {
      setError("Enter your email address first, then request a new verification email.");
      return;
    }
    setResending(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const { error: resendError } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
        options: { emailRedirectTo: window.location.origin + "/auth/callback?next=/projects" },
      });
      if (resendError) throw resendError;
      setMessage("If this address has a pending account, a fresh verification email has been sent. Check your inbox and spam folder.");
      setCanResend(false);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not resend the verification email. Please try again.");
    } finally {
      setResending(false);
    }
  }

  async function verifyEmailCode(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const supabase = createClient();
      const { error: verifyError } = await supabase.auth.verifyOtp({ email: email.trim(), token: verificationCode.trim(), type: "signup" });
      if (verifyError) throw verifyError;
      setAwaitingCode(false);
      setMessage("Email verified successfully. You can now sign in.");
      setMode("signin"); setPassword(""); setVerificationCode("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "That verification code could not be used."); }
    finally { setBusy(false); }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    setCanResend(false);
    try {
      const supabase = createClient();
      const result = mode === "signup"
        ? await supabase.auth.signUp({
            email: email.trim(),
            password,
            options: { emailRedirectTo: window.location.origin + "/auth/callback?next=/projects" },
          })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) {
        if (result.error.message.toLowerCase().includes("email not confirmed")) {
          setCanResend(true);
          throw new Error("Your email address is not verified yet. Request a fresh verification email below.");
        }
        throw result.error;
      }
      if (mode === "signup" && !result.data.session) {
        setAwaitingCode(true);
        setMessage("We sent a verification code to your email. Enter the code below to verify your account.");
        setCanResend(true);
      } else {
        const next = new URLSearchParams(window.location.search).get("next");
        router.replace(next?.startsWith("/") && !next.startsWith("//") ? next : "/projects");
        router.refresh();
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="studio-shell" style={{ minHeight: "100vh", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <section className="studio-form-panel" style={{ width: "100%", maxWidth: 430 }}>
        <Link href="/" className="studio-brand" style={{ paddingBottom: 20 }}><span className="studio-mark">X</span><span>XELVYQ <b>AI</b></span></Link>
        <h1 style={{ fontFamily: "Manrope", fontSize: 27, margin: "12px 0" }}>{mode === "signin" ? "Welcome back." : "Create your account."}</h1>
        <p style={{ color: "#9298a5", fontSize: 12, lineHeight: 1.6 }}>Sign in to save your creative projects and access them across devices.</p>
        <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "22px 0 18px", color: "#9298a5", fontSize: 10, letterSpacing: 1 }}>
          <span style={{ height: 1, flex: 1, background: "rgba(255,255,255,.12)" }} />
          OR CONTINUE WITH EMAIL
          <span style={{ height: 1, flex: 1, background: "rgba(255,255,255,.12)" }} />
        </div>
        {!showForgotPassword && !awaitingCode && <div style={{ display: "grid", gap: 10, marginBottom: 16 }}>
          <button type="button" onClick={() => void signInWithProvider("google")} disabled={busy} style={{ width: "100%", padding: "13px 16px", border: "1px solid rgba(255,255,255,.18)", borderRadius: 10, background: "rgba(255,255,255,.04)", color: "#f4f2f8", fontWeight: 600, cursor: busy ? "wait" : "pointer" }}>
            {busy ? "Connecting…" : "Continue with Google"}
          </button>
          <button type="button" onClick={() => void signInWithProvider("apple")} disabled={busy} style={{ width: "100%", padding: "13px 16px", border: "1px solid rgba(255,255,255,.18)", borderRadius: 10, background: "#f5f5f7", color: "#111", fontWeight: 700, cursor: busy ? "wait" : "pointer" }}>
            {busy ? "Connecting…" : "Continue with Apple"}
          </button>
        </div>}
        {showForgotPassword ? <form onSubmit={event => { event.preventDefault(); void sendPasswordReset(); }}>
          <label className="studio-label" htmlFor="recovery-email">ACCOUNT EMAIL</label>
          <input id="recovery-email" className="studio-input" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your account email" />
          {error && <p className="studio-error" role="alert">{error}</p>}
          {message && <p style={{ color: "#a8e0c8", fontSize: 12, lineHeight: 1.6 }} role="status">{message}</p>}
          <button className="studio-generate" type="submit" disabled={busy}>{busy ? "Sending…" : "Send reset link"}</button>
          <button type="button" onClick={() => { setShowForgotPassword(false); setError(""); setMessage(""); }} style={{ width: "100%", marginTop: 12, padding: 12, border: 0, background: "transparent", color: "#c4adff", cursor: "pointer" }}>Back to sign in</button>
        </form> : awaitingCode ? <form onSubmit={verifyEmailCode}>
          <label className="studio-label" htmlFor="verification-code">EMAIL VERIFICATION CODE</label>
          <input id="verification-code" className="studio-input" inputMode="numeric" autoComplete="one-time-code" maxLength={8} required value={verificationCode} onChange={e => setVerificationCode(e.target.value)} placeholder="Enter the code from your email" />
          {error && <p className="studio-error" role="alert">{error}</p>}
          {message && <p style={{ color: "#a8e0c8", fontSize: 12, lineHeight: 1.6 }} role="status">{message}</p>}
          <button className="studio-generate" type="submit" disabled={busy}>{busy ? "Verifying…" : "Verify email"}</button>
        </form> : <form onSubmit={submit}>
          <label className="studio-label" htmlFor="account-email">EMAIL</label>
          <input id="account-email" className="studio-input" type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
          <label className="studio-label" htmlFor="account-password">PASSWORD</label>
          <input id="account-password" className="studio-input" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={e => setPassword(e.target.value)} />
          {error && <p className="studio-error" role="alert">{error}</p>}
          {message && <p style={{ color: "#a8e0c8", fontSize: 12, lineHeight: 1.6 }} role="status">{message}</p>}
          <button className="studio-generate" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
          {mode === "signin" && <button type="button" onClick={() => { setShowForgotPassword(true); setError(""); setMessage(""); setCanResend(false); }} style={{ width: "100%", marginTop: 12, padding: 10, border: 0, background: "transparent", color: "#c4adff", cursor: "pointer", textAlign: "right" }}>Forgot password?</button>}
        </form>}
        {canResend && <button type="button" onClick={() => void resendVerification()} disabled={resending} style={{ width: "100%", marginTop: 12, padding: "12px 14px", border: "1px solid rgba(196,173,255,.45)", borderRadius: 10, background: "transparent", color: "#c4adff", cursor: resending ? "wait" : "pointer" }}>{resending ? "Sending…" : "Resend verification email"}</button>}
        <p style={{ color: "#9298a5", fontSize: 11, marginTop: 18 }}>{mode === "signin" ? "New to XELVYQ AI?" : "Already have an account?"} <button onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setMessage(""); setCanResend(false); }} style={{ border:  0, background: "none", color: "#c4adff", cursor: "pointer" }}>{mode === "signin" ? "Create an account" : "Sign in"}</button></p>
        <Link href="/" style={{ color: "#9298a5", fontSize: 11 }}>Continue as guest</Link>
      </section>
    </main>
  );
}
