"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Globe2, ShieldCheck, Sparkles } from "lucide-react";
import styles from "../identity-card.module.css";

type CardProfile = { name: string; memberId: string; brand: string };

export default function PublicIdentityCardPage() {
  const params = useParams<{ token: string }>();
  const token = params.token;
  const [profile, setProfile] = useState<CardProfile | null>(null);
  const [pageUrl, setPageUrl] = useState("");
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    setPageUrl(window.location.href);
    fetch("/api/identity-card/" + encodeURIComponent(token), { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Card unavailable.");
        if (active) setProfile(data);
      })
      .catch(reason => { if (active) setError(reason instanceof Error ? reason.message : "Card unavailable."); });
    return () => { active = false; };
  }, [token]);

  const cardUrl = pageUrl;
  const qrUrl = "https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=" + encodeURIComponent(cardUrl);

  return <main className={styles.page}>
    <header className={styles.topbar}><a href="/" className={styles.back}>XELVYQ AI</a><span className={styles.topTag}><span/> DIGITAL ID</span></header>
    <section className={styles.intro}><span className={styles.eyebrow}><Sparkles size={14}/> XELVYQ MEMBER NETWORK</span><h1>One identity.<br/><em>Infinite possibility.</em></h1><p>A personal digital membership card.</p></section>
    {error ? <section className={styles.vaultPanel}><h2>Card unavailable</h2><p>{error}</p></section> : !profile ? <section className={styles.vaultPanel}>Loading secure card…</section> : <>
      <section className={styles.cardStage}>
        <article className={styles.face} style={{ position:"relative", minHeight:310, display:"flex", flexDirection:"column", justifyContent:"space-between" }}>
          <div className={styles.cardTop}><div className={styles.cardBrand}><span className={styles.xMark}>X</span><div><strong>XELVYQ AI</strong><small>Think beyond. Build what’s next.</small></div></div><span className={styles.global}>GLOBAL<br/>IDENTITY</span></div>
          <div className={styles.cardBody}><div className={styles.memberData}><small>IDENTITY HOLDER</small><strong className={styles.holder}>{profile.name}</strong><small>MEMBER REFERENCE</small><strong className={styles.idText}>{profile.memberId}</strong><small>MEMBERSHIP</small><strong>XELVYQ AI MEMBER</strong></div><div className={styles.orb}><div className={styles.orbX}>X</div><span>INTELLIGENCE<br/>NETWORK</span></div></div>
          <div className={styles.cardBottom}><span>✦ XELVYQ AI / DIGITAL MEMBER ID</span><strong>∞ <small>LIMITLESS<br/>POSSIBILITIES</small></strong></div>
        </article>
      </section>
      <section className={styles.vaultPanel} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:20, flexWrap:"wrap" }}>
        <div><span className={styles.eyebrow}><ShieldCheck size={14}/> PUBLIC CARD LINK</span><h2>{profile.name}</h2><p className={styles.idText}>{profile.memberId}</p><p className={styles.vaultFine}>STATUS: ACTIVE · EMAIL VERIFIED BY XELVYQ<br/>This card displays only the member name and XELVYQ member reference. It does not show email, PIN, recovery phrase or private vault content.</p></div>
        <div className={styles.qrCard}><img src={qrUrl} alt="QR code for this XELVYQ member card"/><small>SCAN TO OPEN CARD</small></div>
      </section>
    </>}
    <p className={styles.disclaimer}><ShieldCheck size={14}/> Digital membership card only. Not a government ID, financial card or independently verified identity document.</p>
    <footer className={styles.footer}><span>XELVYQ AI</span><span><Globe2 size={12}/> Think beyond. Build what’s next.</span></footer>
  </main>;
}
