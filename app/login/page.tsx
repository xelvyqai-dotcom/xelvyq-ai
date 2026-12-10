"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [authError, setAuthError] = useState(false);
  useEffect(() => { setAuthError(new URLSearchParams(window.location.search).get("error") === "auth_callback"); }, []);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { name: name.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/`,
          },
        });
        if (error) throw error;
        setMessage(data.session
          ? "Your account is ready. You can now use XELVYQ AI."
          : "Check your email to confirm your account, then sign in.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
        router.replace("/");
        router.refresh();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link href="/" className="auth-back">← Back to XELVYQ AI</Link>
        <div className="auth-mark">X</div>
        <p className="auth-eyebrow">YOUR AI WORKSPACE</p>
        <h1>{mode === "signin" ? "Welcome back." : "Create your account."}</h1>
        <p className="auth-intro">Sign in to keep your XELVYQ account and plan connected across sessions.</p>
        {authError && <p className="auth-message">Email confirmation could not be completed. Please try again.</p>}
        <form onSubmit={submit} className="auth-form">
          {mode === "signup" && <label>Name<input autoComplete="name" value={name} onChange={e => setName(e.target.value)} required maxLength={80} /></label>}
          <label>Email<input type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} required /></label>
          <label>Password<input type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={e => setPassword(e.target.value)} minLength={8} required /></label>
          <button type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
        </form>
        {message && <p className="auth-message" role="status">{message}</p>}
        <p className="auth-switch">{mode === "signin" ? "New to XELVYQ?" : "Already have an account?"}{" "}
          <button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setMessage(""); }}>
            {mode === "signin" ? "Create account" : "Sign in"}
          </button>
        </p>
        <p className="auth-legal">By continuing, you agree to use XELVYQ AI responsibly. Read our <Link href="/privacy">Privacy Policy</Link>.</p>
      </section>
    </main>
  );
}
