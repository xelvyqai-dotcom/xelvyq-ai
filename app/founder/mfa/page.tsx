"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";

type TotpFactor = { id: string };

function FounderMfaContent() {
  const router = useRouter();
  const search = useSearchParams();
  const requestedNext = search.get("next") || "/founder/portal";
  const nextPath = requestedNext === "/founder/portal" || requestedNext.startsWith("/founder/portal/")
    ? requestedNext
    : "/founder/portal";
  const [factor, setFactor] = useState<TotpFactor | null>(null);
  const [qrCode, setQrCode] = useState("");
  const [secret, setSecret] = useState("");
  const [code, setCode] = useState("");
  const [mode, setMode] = useState<"loading" | "enroll" | "challenge" | "error">("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const supabase = createClient();
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          router.replace("/founder/sign-in");
          return;
        }
        const { data, error } = await supabase.auth.mfa.listFactors();
        if (error) throw error;
        const verified = (data.totp || []).find((item) => item.status === "verified");
        if (verified) {
          if (active) {
            setFactor(verified);
            setMode("challenge");
          }
          return;
        }
        const { data: enrolled, error: enrollError } = await supabase.auth.mfa.enroll({
          factorType: "totp",
          friendlyName: "XELVYQ AI Founder Portal",
        });
        if (enrollError) throw enrollError;
        if (active) {
          setFactor({ id: enrolled.id });
          setQrCode(enrolled.totp.qr_code);
          setSecret(enrolled.totp.secret);
          setMode("enroll");
        }
      } catch {
        if (active) {
          setMessage("MFA setup could not be started. Please sign in again or contact the project administrator.");
          setMode("error");
        }
      }
    })();
    return () => { active = false; };
  }, [router]);

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!factor) return;
    setBusy(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.mfa.challengeAndVerify({
        factorId: factor.id,
        code: code.replace(/\s/g, ""),
      });
      if (error) throw error;
      router.replace(nextPath.startsWith("/founder/portal") ? nextPath : "/founder/portal");
      router.refresh();
    } catch {
      setMessage("That code could not be verified. Check your authenticator app and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main style={{ minHeight: "100svh", display: "grid", placeItems: "center", padding: 24, background: "radial-gradient(circle at 50% 0%, #241a3d 0%, #0b0b12 48%, #07070a 100%)", color: "#f8f7ff", fontFamily: "Arial,sans-serif" }}>
      <section style={{ width: "min(100%, 480px)", padding: "clamp(26px, 6vw, 42px)", border: "1px solid #51427b", borderRadius: 22, background: "rgba(17,17,29,.97)", boxShadow: "0 24px 80px rgba(0,0,0,.45)" }}>
        <p style={{ color: "#bba4ff", fontSize: 11, fontWeight: 800, letterSpacing: ".2em" }}>XELVYQ AI · MULTI-FACTOR SECURITY</p>
        <h1 style={{ fontSize: 28, lineHeight: 1.2 }}>Founder verification</h1>
        {mode === "loading" && <p style={{ color: "#c5c5d4" }}>Checking your security setup…</p>}
        {mode === "enroll" && <>
          <p style={{ color: "#c5c5d4", fontSize: 14, lineHeight: 1.7 }}>Add this account to an authenticator app (such as 1Password, Google Authenticator or Microsoft Authenticator). Scan the QR code, then enter the six-digit code to activate MFA.</p>
          {qrCode && <div style={{ background: "#fff", padding: 12, borderRadius: 12, width: "fit-content", margin: "18px auto" }}><img src={qrCode} alt="Authenticator setup QR code" style={{ width: 190, height: 190 }} /></div>}
          <p style={{ color: "#a9a6bb", fontSize: 12 }}>If you cannot scan the QR code, enter this setup key manually:</p>
          <code style={{ display: "block", overflowWrap: "anywhere", padding: 12, borderRadius: 9, background: "#090910", color: "#e8ddff" }}>{secret}</code>
        </>}
        {mode === "challenge" && <p style={{ color: "#c5c5d4", fontSize: 14, lineHeight: 1.7 }}>Enter the current six-digit code from your registered authenticator app to continue to the private Founder Portal.</p>}
        {(mode === "enroll" || mode === "challenge") && <form onSubmit={verify} style={{ marginTop: 20 }}>
          <label htmlFor="totp-code" style={{ display: "block", color: "#c9c4dc", fontSize: 11, fontWeight: 800, letterSpacing: ".12em", marginBottom: 8 }}>AUTHENTICATOR CODE</label>
          <input id="totp-code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9 ]{6,8}" maxLength={8} required value={code} onChange={event => setCode(event.target.value)} style={{ boxSizing: "border-box", width: "100%", padding: 14, borderRadius: 10, border: "1px solid #3d3a52", background: "#0b0b13", color: "#fff", marginBottom: 16, letterSpacing: ".25em", fontSize: 20 }} />
          <button type="submit" disabled={busy || code.replace(/\s/g, "").length < 6} style={{ width: "100%", minHeight: 50, border: 0, borderRadius: 10, background: "#bba4ff", color: "#160f25", fontWeight: 900 }}>{busy ? "Verifying…" : mode === "enroll" ? "Activate MFA and enter portal" : "Verify and enter portal"}</button>
        </form>}
        {message && <p role="alert" style={{ color: "#fca5a5", fontSize: 13, lineHeight: 1.6 }}>{message}</p>}
        <p style={{ color: "#9695a8", fontSize: 12, lineHeight: 1.7, marginTop: 22 }}>Your Founder Portal requires both your authorized account and a verified second factor. Keep your authenticator and recovery options secure.</p>
        <a href="/founder/sign-in" style={{ display: "inline-block", marginTop: 12, color: "#c9b9ff", fontSize: 13 }}>← Return to founder sign-in</a>
      </section>
    </main>
  );
}


export default function FounderMfaPage() {
  return (
    <Suspense fallback={<main style={{ minHeight: "100svh", display: "grid", placeItems: "center", background: "#0b0b12", color: "#f8f7ff", fontFamily: "Arial,sans-serif" }}>Loading founder verification…</main>}>
      <FounderMfaContent />
    </Suspense>
  );
}
