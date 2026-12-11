"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "../../lib/supabase/client";
import "../studio/studio.css";

export default function LoginPage() {
  const router = useRouter();
  const search = useSearchParams();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const supabase = createClient();
      const result = mode === "signup"
        ? await supabase.auth.signUp({ email: email.trim(), password, options: { emailRedirectTo: window.location.origin + "/auth/callback?next=/projects" } })
        : await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (result.error) throw result.error;
      if (mode === "signup" && !result.data.session) {
        setMessage("Check your email to confirm your account, then sign in.");
      } else {
        const next = search.get("next");
        router.replace(next?.startsWith("/") && !next.startsWith("//") ? next : "/projects");
        router.refresh();
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Sign-in failed. Please try again.");
    } finally { setBusy(false); }
  }

  return (
    <main className="studio-shell" style={{ minHeight: "100vh", alignItems: "center", justifyContent: "center", padding: 20 }}>
      <section className="studio-form-panel" style={{ width: "100%", maxWidth: 430 }}>
        <Link href="/" className="studio-brand" style={{ paddingBottom: 20 }}><span className="studio-mark">X</span><span>XELVYQ <b>AI</b></span></Link>
        <h1 style={{ fontFamily: "Manrope", fontSize: 27, margin: "12px 0" }}>{mode === "signin" ? "Welcome back." : "Create your account."}</h1>
        <p style={{ color: "#9298a5", fontSize: 12, lineHeight: 1.6 }}>Sign in to save your creative projects and access them across devices.</p>
        <form onSubmit={submit}>
          <label className="studio-label" htmlFor="account-email">EMAIL</label>
          <input id="account-email" className="studio-input" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} />
          <label className="studio-label" htmlFor="account-password">PASSWORD</label>
          <input id="account-password" className="studio-input" type="password" autoComplete={mode === "signin" ? "current-password" : "new-password"} minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} />
          {error && <p className="studio-error" role="alert">{error}</p>}
          {message && <p style={{ color: "#a8e0c8", fontSize: 12 }}>{message}</p>}
          <button className="studio-generate" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
        </form>
        <p style={{ color: "#9298a5", fontSize: 11, marginTop: 18 }}>{mode === "signin" ? "New to XELVYQ AI?" : "Already have an account?"} <button onClick={()=>{setMode(mode==="signin"?"signup":"signin");setError("");setMessage("");}} style={{ border:0,background:"none",color:"#c4adff",cursor:"pointer" }}>{mode==="signin"?"Create an account":"Sign in"}</button></p>
        <Link href="/" style={{ color: "#9298a5", fontSize: 11 }}>Continue as guest</Link>
      </section>
    </main>
  );
}
