"use client";

import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";

function safeCallbackUrl() {
  const requested = new URLSearchParams(window.location.search).get("callbackUrl");
  return requested && requested.startsWith("/") && !requested.startsWith("//")
    ? requested
    : "/";
}

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function resumeExistingSession() {
      try {
        const response = await fetch("/api/auth/session", {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (!response.ok) return;
        const session = await response.json();
        if (!cancelled && session?.user) {
          window.location.replace(safeCallbackUrl());
        }
      } catch {
        // Keep the sign-in screen usable if the session endpoint is unavailable.
      }
    }
    void resumeExistingSession();
    return () => {
      cancelled = true;
    };
  }, []);

  async function continueWithGoogle() {
    setLoading(true);
    setError("");
    try {
      await signIn("google", { callbackUrl: safeCallbackUrl() });
    } catch {
      setError("Google sign-in could not be completed. Please try again.");
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card" aria-labelledby="login-title">
        <div className="login-brand">
          <div className="login-mark" aria-hidden="true">X</div>
          <div className="login-brand-name">XELVYQ<span> AI</span></div>
        </div>
        <div className="login-eyebrow">YOUR AI WORKSPACE</div>
        <h1 className="login-title" id="login-title">Think beyond.</h1>
        <p className="login-description">Sign in securely with Google to continue to your ideas, research, writing and building workspace.</p>
        <button className="google-signin" type="button" onClick={() => void continueWithGoogle()} disabled={loading}>
          <span className="google-g" aria-hidden="true">G</span>
          {loading ? "Connecting to Google…" : "Continue with Google"}
        </button>
        {error && <p className="login-error" role="alert">{error}</p>}
        <p className="login-footnote">By continuing, you agree to use XELVYQ AI responsibly. Read our <a href="/privacy">Privacy &amp; Data Policy</a>.</p>
      </section>
    </main>
  );
}
