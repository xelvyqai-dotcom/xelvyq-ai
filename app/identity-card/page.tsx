"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { ArrowLeft, Copy, Check, Download, ShieldCheck, Wifi, Globe2, Sparkles, RotateCw } from "lucide-react";
import styles from "./identity-card.module.css";

export default function IdentityCardPage() {
  const [name, setName] = useState("XELVYQ MEMBER");
  const [email, setEmail] = useState("");
  const [memberId, setMemberId] = useState("MEMBER");
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void supabase.auth.getUser().then(({ data }) => {
      if (!active || !data.user) return;
      const user = data.user;
      const label = user.user_metadata?.display_name || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "XELVYQ MEMBER";
      setName(String(label).toUpperCase());
      setEmail(user.email || "");
      setMemberId(user.id ? "XQ-" + user.id.replace(/-/g, "").slice(0, 10).toUpperCase() : "MEMBER");
    }).catch(() => {});
    return () => { active = false; };
  }, []);

  const [nfcStatus, setNfcStatus] = useState("");
  const cardUrl = "https://xelvyqai.live/identity-card";

  async function writeNfc() {
    setNfcStatus("");
    try {
      if (!("NDEFReader" in window)) {
        setNfcStatus("This browser cannot write NFC tags. iPhone: use NFC Tools → Write → Add a URL/URI record → enter the copied XELVYQ link → Write. Android: open this page in Chrome and use Write NFC tag.");
        return;
      }
      // @ts-expect-error Web NFC is not yet included in every TypeScript DOM library.
      const ndef = new window.NDEFReader();
      await ndef.write({ records: [{ recordType: "url", data: cardUrl }] });
      setNfcStatus("NFC tag programmed. Compatible Android phones and iPhones can tap the tag to open your XELVYQ identity page.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "NFC write was cancelled or unavailable.";
      setNfcStatus(message);
    }
  }

  async function copyId() {
    try {
      await navigator.clipboard.writeText(memberId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {}
  }

  function printCard() {
    window.print();
  }

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <a href="/workspace" className={styles.back}><ArrowLeft size={17} /> Workspace</a>
        <div className={styles.brand}><span className={styles.brandMark}>X</span> XELVYQ <b>AI</b></div>
        <span className={styles.topTag}><span /> DIGITAL ID</span>
      </header>

      <section className={styles.intro}>
        <span className={styles.eyebrow}><Sparkles size={14} /> YOUR XELVYQ IDENTITY</span>
        <h1>One identity.<br /><em>Infinite possibility.</em></h1>
        <p>Your personal XELVYQ AI member card. Flip it to explore the secure-design reverse.</p>
      </section>

      <section className={styles.cardStage} aria-label="Interactive XELVYQ identity card">
        <button type="button" className={styles.flipButton} onClick={() => setFlipped(!flipped)}><RotateCw size={15} /> {flipped ? "Show front" : "Flip card"}</button>
        <div className={styles.perspective}>
          <div className={`${styles.card} ${flipped ? styles.flipped : ""}`}>
            <article className={`${styles.face} ${styles.front}`}>
              <div className={styles.cardTop}>
                <div className={styles.cardBrand}><span className={styles.xMark}>X</span><div><strong>XELVYQ AI</strong><small>Think beyond. Build what’s next.</small></div></div>
                <span className={styles.global}>GLOBAL<br />IDENTITY</span>
              </div>
              <div className={styles.cardBody}>
                <div className={styles.chipArea}><div className={styles.chip}><i/><i/><i/><i/><i/><i/></div><Wifi size={29} className={styles.contactless}/></div>
                <div className={styles.memberData}>
                  <small>IDENTITY HOLDER</small><strong className={styles.holder}>{name}</strong>
                  <small>MEMBER REFERENCE</small><strong className={styles.idText}>{memberId}</strong>
                  <small>ACCESS</small><strong> XELVYQ AI MEMBER</strong>
                  {email && <span className={styles.email}>{email}</span>}
                </div>
                <div className={styles.orb}><div className={styles.orbX}>X</div><span>INTELLIGENCE<br/>NETWORK</span></div>
              </div>
              <div className={styles.cardBottom}><span>✦ XELVYQ AI / DIGITAL MEMBER ID</span><strong>∞ <small>LIMITLESS<br/>POSSIBILITIES</small></strong></div>
            </article>
            <article className={`${styles.face} ${styles.back}`}>
              <div className={styles.magstripe}/>
              <div className={styles.backContent}>
                <div><span className={styles.eyebrow}>XELVYQ AI / MEMBER NETWORK</span><h2>Identity built<br/>for what’s next.</h2><p>This is a digital membership concept for your XELVYQ AI account.</p></div>
                <div className={styles.qrMock}><div className={styles.qrGrid}>▦</div><small>ACCOUNT ID<br/>NOT A PAYMENT TOKEN</small></div>
              </div>
              <div className={styles.backFooter}><span><ShieldCheck size={15}/> ACCOUNT-BASED ID</span><span><Globe2 size={15}/> DIGITAL MEMBER</span></div>
            </article>
          </div>
        </div>
        <p className={styles.hint}>Tap “Flip card” to turn your identity card.</p>
      </section>

      <section className={styles.nfcPanel}>
        <div className={styles.nfcIcon}><Wifi size={25}/></div>
        <div className={styles.nfcCopy}>
          <span className={styles.eyebrow}>ANDROID + APPLE / NFC</span>
          <h2>One tap. Both platforms.</h2>
          <p>Program a blank NFC card or sticker once. Its standard URL record can open your XELVYQ identity page on compatible Android phones and iPhones.</p>
          <div className={styles.nfcActions}>
            <button type="button" className={styles.primary} onClick={writeNfc}><Wifi size={16}/> Write NFC tag</button>
            <button type="button" className={styles.secondary} onClick={() => { void navigator.clipboard.writeText(cardUrl); setNfcStatus("Identity link copied. iPhone: paste it into NFC Tools → Write → Add a URL/URI record. Android: open this page in Chrome and use Write NFC tag."); }}><Copy size={16}/> Copy NFC link</button>
          </div>
          {nfcStatus && <p className={styles.nfcStatus} role="status">{nfcStatus}</p>}
          <div className={styles.nfcNote}>
            <p><strong>Android:</strong> Open this page in a compatible, NFC-enabled Android phone using Chrome, then choose “Write NFC tag”.</p>
            <p><strong>iPhone:</strong> Copy the link, open NFC Tools, choose Write → Add a URL/URI record, paste the link, then write it to the blank tag.</p>
            <p>Use a blank NFC NTAG213 or NTAG215 card/sticker. NFC writing support varies by device and browser. After programming, NFC reading is supported by most modern NFC-enabled Android phones and iPhones (iPhone XS or later). A QR/link fallback can also be used.</p>
          </div>
        </div>
      </section>

      <section className={styles.actions}>
        <div className={styles.memberRef}><span>YOUR MEMBER REFERENCE</span><strong>{memberId}</strong></div>
        <button type="button" className={styles.secondary} onClick={copyId}>{copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? "Copied" : "Copy ID"}</button>
        <button type="button" className={styles.primary} onClick={printCard}><Download size={16}/> Save / Print card</button>
      </section>
      <p className={styles.disclaimer}><ShieldCheck size={14}/> Digital membership concept only. It is not a government ID, payment card, access credential, or independently verified identity. NFC only opens the public profile URL; it does not authenticate the holder.</p>
      <footer className={styles.footer}><span>XELVYQ AI</span><span>Think beyond. Build what’s next.</span></footer>
    </main>
  );
}
