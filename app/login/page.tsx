"use client";

import { useEffect } from "react";

export default function LoginPage() {
  useEffect(() => {
    // Google sign-in is temporarily disabled; send visitors back to public chat.
    window.location.replace("/");
  }, []);

  return (
    <main className="login-page">
      <section className="login-card" aria-live="polite">
        <div className="login-brand">
          <div className="login-mark" aria-hidden="true">X</div>
          <div className="login-brand-name">XELVYQ<span> AI</span></div>
        </div>
        <p className="login-description">Sign-in is temporarily unavailable. Returning you to the chat…</p>
      </section>
    </main>
  );
}
