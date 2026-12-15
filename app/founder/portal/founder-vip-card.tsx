"use client";

import { useMemo, useState } from "react";

type Props = { name: string; destination: string };

export default function FounderVipCard({ name, destination }: Props) {
  const [copied, setCopied] = useState(false);
  const qr = useMemo(
    () => "https://api.qrserver.com/v1/create-qr-code/?size=240x240&margin=10&color=111111&bgcolor=ffffff&data=" + encodeURIComponent(destination),
    [destination],
  );

  async function copyDestination() {
    try {
      await navigator.clipboard.writeText(destination);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  }

  return (
    <section aria-labelledby="founder-vip-title" style={{ marginBottom: 30 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "end", gap: 14, flexWrap: "wrap", marginBottom: 16 }}>
        <div>
          <p style={{ color: "#c9b8ff", letterSpacing: ".2em", fontSize: 10, fontWeight: 800, margin: "0 0 8px" }}>EXCLUSIVE FOUNDER EDITION</p>
          <h2 id="founder-vip-title" style={{ margin: 0, fontSize: "clamp(23px,3vw,32px)" }}>Black Platinum · VIP 001</h2>
          <p style={{ color: "#a7a8ba", margin: "8px 0 0", fontSize: 13 }}>Your private founder identity pass, available in this verified dashboard.</p>
        </div>
        <span style={{ border: "1px solid #a9a9b8", color: "#e5e5ec", borderRadius: 999, padding: "7px 11px", fontSize: 10, letterSpacing: ".12em" }}>● DIGITAL PASS ACTIVE</span>
      </div>

      <div className="founder-vip-card" style={{ position: "relative", overflow: "hidden", minHeight: 260, borderRadius: 22, padding: "clamp(22px,4vw,34px)", border: "1px solid #9da0aa", background: "linear-gradient(132deg,#08090d 0%,#24262c 28%,#090a0e 58%,#34363d 100%)", boxShadow: "0 24px 65px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.35)", color: "#f4f4f6" }}>
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, opacity: .22, pointerEvents: "none", backgroundImage: "repeating-linear-gradient(112deg,transparent 0,transparent 3px,rgba(255,255,255,.13) 4px,transparent 5px)" }} />
        <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "start", gap: 16 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 44, height: 44, display: "grid", placeItems: "center", borderRadius: 12, border: "1px solid #c4c6d0", color: "#f5f5f7", fontSize: 30, fontWeight: 900, textShadow: "0 0 18px #aaa" }}>X</div>
            <div><strong style={{ letterSpacing: ".2em", fontSize: 15 }}>XELVYQ AI</strong><div style={{ color: "#c7c8d0", fontSize: 9, letterSpacing: ".2em", marginTop: 5 }}>FOUNDER CIRCLE</div></div>
          </div>
          <div style={{ textAlign: "right", color: "#d7d8df", fontSize: 9, lineHeight: 1.8, letterSpacing: ".17em" }}>BLACK PLATINUM<br/>PRIVATE ACCESS</div>
        </div>

        <div style={{ position: "relative", display: "flex", alignItems: "end", justifyContent: "space-between", gap: 18, marginTop: 46 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ color: "#b9bbc4", fontSize: 9, letterSpacing: ".2em" }}>CARDHOLDER · FOUNDER & CEO</div>
            <div style={{ fontSize: "clamp(19px,3.4vw,27px)", fontWeight: 750, letterSpacing: ".06em", marginTop: 8, overflowWrap: "anywhere" }}>{name}</div>
            <div style={{ color: "#d1d2d8", fontFamily: "monospace", fontSize: 12, letterSpacing: ".2em", marginTop: 13 }}>XQ · FOUNDER · 0001</div>
          </div>
          <div aria-hidden="true" style={{ flexShrink: 0, width: 78, height: 78, borderRadius: "50%", display: "grid", placeItems: "center", border: "1px solid #c7c9d2", color: "#e4e5ea", fontSize: 42, fontWeight: 800, textShadow: "0 0 20px #fff", boxShadow: "inset 0 0 25px rgba(255,255,255,.14),0 0 25px rgba(255,255,255,.12)" }}>X</div>
        </div>

        <div style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, borderTop: "1px solid rgba(225,226,232,.32)", marginTop: 25, paddingTop: 13, color: "#c9cad1", fontSize: 9, letterSpacing: ".16em" }}>
          <span>FOUNDING ACCESS · 001</span><span>PLATINUM SERIES</span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) auto", gap: 18, alignItems: "center", background: "#11121d", border: "1px solid #292a3a", borderRadius: 16, padding: 18, marginTop: 14 }}>
        <div>
          <strong style={{ display: "block", marginBottom: 7 }}>Founder access features</strong>
          <ul style={{ color: "#c2c3d1", fontSize: 12, lineHeight: 1.9, paddingLeft: 18, margin: 0 }}>
            <li>Private founder dashboard shortcut</li>
            <li>QR access link and NFC-tag destination</li>
            <li>Print-friendly digital card layout</li>
            <li>Founder-only access remains protected by account verification</li>
          </ul>
          <p style={{ color: "#8f91a4", fontSize: 10, lineHeight: 1.6, marginBottom: 0 }}>NFC-ready means this secure URL can be written to a separately purchased NFC tag. This website cannot create a physical metal card or program a tag by itself.</p>
          <div style={{ display: "flex", gap: 9, flexWrap: "wrap", marginTop: 14 }}>
            <button type="button" onClick={copyDestination} style={{ border: "1px solid #777986", background: "#20212a", color: "#fff", borderRadius: 9, padding: "10px 13px", cursor: "pointer", fontSize: 12 }}>{copied ? "Copied access link" : "Copy NFC access link"}</button>
            <button type="button" onClick={() => window.print()} style={{ border: "1px solid #aeb0ba", background: "linear-gradient(110deg,#d8d9de,#858892)", color: "#101116", borderRadius: 9, padding: "10px 13px", cursor: "pointer", fontWeight: 700, fontSize: 12 }}>Print founder card</button>
          </div>
        </div>
        <div style={{ background: "#fff", borderRadius: 12, padding: 8, width: 112 }}>
          <img src={qr} alt="QR code for the private founder dashboard" width="96" height="96" style={{ display: "block", width: "100%", height: "auto" }} />
          <div style={{ color: "#111", fontSize: 8, textAlign: "center", marginTop: 5, letterSpacing: ".08em" }}>FOUNDER ACCESS</div>
        </div>
      </div>
      <style jsx>{`
        @media print {
          body { background: #fff !important; }
          .founder-vip-card { break-inside: avoid; print-color-adjust: exact; -webkit-print-color-adjust: exact; }
        }
      `}</style>
    </section>
  );
}
