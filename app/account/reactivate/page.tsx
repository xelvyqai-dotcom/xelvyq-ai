"use client";

import { useState } from "react";
import Link from "next/link";

export default function ReactivateAccountPage() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function reactivate() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/account", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "reactivate" }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not reactivate account.");
      window.location.assign("/");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not reactivate account.");
      setBusy(false);
    }
  }
  return <main className="studio-shell" style={{ minHeight: "100vh", alignItems: "center", justifyContent: "center", padding: 20 }}>
    <section className="studio-form-panel" style={{ width: "100%", maxWidth: 430 }}>
      <div className="studio-brand" style={{ paddingBottom: 20 }}><span className="studio-mark">X</span><span>XELVYQ <b>AI</b></span></div>
      <h1 style={{ fontFamily: "Manrope", fontSize: 27, margin: "12px 0" }}>Account deactivated</h1>
      <p style={{ color: "#9298a5", fontSize: 13, lineHeight: 1.7 }}>Your account is currently inactive. Reactivate it to continue using XELVYQ AI.</p>
      {error && <p className="studio-error" role="alert">{error}</p>}
      <button className="studio-generate" type="button" disabled={busy} onClick={() => void reactivate()}>{busy ? "Reactivating…" : "Reactivate account"}</button>
      <p style={{ color: "#9298a5", fontSize: 11, marginTop: 18 }}>Want to leave instead? <Link href="/login" style={{ color: "#c4adff" }}>Sign out or switch account</Link></p>
    </section>
  </main>;
}
