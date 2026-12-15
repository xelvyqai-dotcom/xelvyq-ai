"use client";

import { useEffect, useState } from "react";
import { createClient } from "../../lib/supabase/client";
import { ArrowLeft, Copy, Check, Download, ShieldCheck, Wifi, Globe2, Sparkles, RotateCw } from "lucide-react";
import styles from "./identity-card.module.css";

export default function IdentityCardPage() {
  const [name, setName] = useState("XELVYQ MEMBER");
  const [email, setEmail] = useState("");
  const [profileName, setProfileName] = useState("");
  const [cardStatus, setCardStatus] = useState("");
  const [cardBusy, setCardBusy] = useState(false);
  const [authState, setAuthState] = useState<"checking" | "signed_out" | "signed_in">("checking");
  const [memberId, setMemberId] = useState("MEMBER");
  const [flipped, setFlipped] = useState(false);
  const [copied, setCopied] = useState(false);
  const [vaultPin, setVaultPin] = useState("");
  const [vaultConfirm, setVaultConfirm] = useState("");
  const [vaultEntry, setVaultEntry] = useState("");
  const [vaultUnlocked, setVaultUnlocked] = useState(false);
  const [vaultExists, setVaultExists] = useState(false);
  const [vaultStatus, setVaultStatus] = useState("");
  const [vaultEntries, setVaultEntries] = useState<string[]>([]);
  const [recoveryPhrase, setRecoveryPhrase] = useState("");
  const [recoveryInput, setRecoveryInput] = useState("");
  const [recoveryDisplay, setRecoveryDisplay] = useState("");
  const [recovered, setRecovered] = useState(false);
  const [vaultMode, setVaultMode] = useState<"pin" | "recovery">("pin");
  const [vaultKeyBytes, setVaultKeyBytes] = useState("");

  useEffect(() => {
    let active = true;
    let loadedUserId = "";
    const supabase = createClient();

    async function loadMember(user: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null) {
      if (!active) return;
      if (!user) {
        loadedUserId = "";
        setAuthState("signed_out");
        setName("XELVYQ MEMBER");
        setProfileName("");
        setEmail("");
        setMemberId("MEMBER");
        setCardUrl("https://xelvyqai.live/identity-card");
        setCardStatus("SIGN IN REQUIRED — Sign in to your XELVYQ account to load or activate your personal membership card.");
        return;
      }
      if (loadedUserId === user.id) return;
      loadedUserId = user.id;
      setAuthState("signed_in");
      const label = user.user_metadata?.display_name || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "XELVYQ MEMBER";
      const initialName = String(label).trim().slice(0, 48);
      setName(initialName.toUpperCase());
      setProfileName(initialName);
      setEmail(user.email || "");
      setCardStatus("CHECKING — Loading your account-linked membership card…");
      try {
        const response = await fetch("/api/identity-card", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ displayName: initialName }),
        });
        const result = await response.json();
        if (!response.ok) {
          if (result.status === "pending_email_verification") {
            setCardStatus("PENDING VERIFICATION — Check your email and verify your address. Your card can activate after verification.");
            return;
          }
          throw new Error(result.error || "Could not load your card. Please sign in again.");
        }
        if (!active) return;
        setName(String(result.name).toUpperCase());
        setProfileName(String(result.name));
        setMemberId(result.memberId);
        setCardUrl(result.cardUrl);
        setCardStatus("ACTIVE — Your email is verified and your XELVYQ membership card is active.");
      } catch (reason) {
        if (active) setCardStatus(reason instanceof Error ? reason.message : "Could not load your membership card.");
      }
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_OUT") void loadMember(null);
      else if (event === "SIGNED_IN" && session?.user) void loadMember(session.user);
    });

    void supabase.auth.getUser().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setAuthState("signed_out");
        setCardStatus("SESSION CHECK FAILED — Please sign in again to load your membership card.");
        return;
      }
      void loadMember(data.user);
    }).catch(() => {
      if (active) {
        setAuthState("signed_out");
        setCardStatus("SESSION CHECK FAILED — Please sign in again to load your membership card.");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const [nfcStatus, setNfcStatus] = useState("");
  const [platform, setPlatform] = useState<"ios" | "android" | "other">("other");
  const [cardUrl, setCardUrl] = useState("https://xelvyqai.live/identity-card");
  const vaultStorageKey = "xelvyq_private_vault_v1";

  useEffect(() => {
    try { setVaultExists(Boolean(localStorage.getItem(vaultStorageKey))); } catch {}
  }, []);

  async function deriveVaultKey(pin: string, salt: Uint8Array) {
    const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin) as unknown as BufferSource, "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt as unknown as ArrayBuffer, iterations: 310000, hash: "SHA-256" }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  function toBase64(bytes: Uint8Array) { return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join("")); }
  function fromBase64(value: string) { return Uint8Array.from(atob(value), char => char.charCodeAt(0)); }
  function makeRecoveryPhrase() {
    const words = ["amber","anchor","april","bamboo","beacon","birch","breeze","canyon","cobalt","comet","coral","dawn","delta","ember","falcon","forest","glacier","harbor","ivory","jasmine","lantern","maple","meadow","meteor","nectar","ocean","orbit","pebble","quartz","raven","silver","willow"];
    const bytes = crypto.getRandomValues(new Uint8Array(24));
    return Array.from(bytes, value => words[value & 31]).join(" ");
  }
  async function deriveSecretKey(secret: string, salt: Uint8Array) {
    const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: salt as unknown as BufferSource, iterations: 310000, hash: "SHA-256" }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function saveVault(entries: string[], pin: string, phrase: string) {
    const vaultKey = crypto.getRandomValues(new Uint8Array(32));
    const pinSalt = crypto.getRandomValues(new Uint8Array(16)), recoverySalt = crypto.getRandomValues(new Uint8Array(16));
    const pinIv = crypto.getRandomValues(new Uint8Array(12)), recoveryIv = crypto.getRandomValues(new Uint8Array(12)), dataIv = crypto.getRandomValues(new Uint8Array(12));
    const pinKey = await deriveSecretKey(pin, pinSalt), recoveryKey = await deriveSecretKey(phrase, recoverySalt);
    const pinWrap = await crypto.subtle.encrypt({ name: "AES-GCM", iv: pinIv as unknown as BufferSource }, pinKey, vaultKey as unknown as BufferSource);
    const recoveryWrap = await crypto.subtle.encrypt({ name: "AES-GCM", iv: recoveryIv as unknown as BufferSource }, recoveryKey, vaultKey as unknown as BufferSource);
    const dataKey = await crypto.subtle.importKey("raw", vaultKey as unknown as BufferSource, { name: "AES-GCM" }, false, ["encrypt"]);
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv: dataIv as unknown as BufferSource }, dataKey, new TextEncoder().encode(JSON.stringify(entries)));
    localStorage.setItem(vaultStorageKey, JSON.stringify({ version: 2, pinSalt: toBase64(pinSalt), pinIv: toBase64(pinIv), pinWrap: toBase64(new Uint8Array(pinWrap)), recoverySalt: toBase64(recoverySalt), recoveryIv: toBase64(recoveryIv), recoveryWrap: toBase64(new Uint8Array(recoveryWrap)), dataIv: toBase64(dataIv), data: toBase64(new Uint8Array(data)) }));
    setVaultExists(true); setVaultKeyBytes(toBase64(vaultKey));
  }
  async function persistVaultEntries(entries: string[]) {
    const raw = localStorage.getItem(vaultStorageKey); if (!raw || !vaultKeyBytes) throw new Error("Vault key unavailable");
    const record = JSON.parse(raw), iv = crypto.getRandomValues(new Uint8Array(12));
    const key = await crypto.subtle.importKey("raw", fromBase64(vaultKeyBytes) as unknown as BufferSource, { name: "AES-GCM" }, false, ["encrypt"]);
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as unknown as BufferSource }, key, new TextEncoder().encode(JSON.stringify(entries)));
    localStorage.setItem(vaultStorageKey, JSON.stringify({ ...record, dataIv: toBase64(iv), data: toBase64(new Uint8Array(data)) }));
  }
  async function readVaultEntries(record: any, keyBytes: Uint8Array) {
    const key = await crypto.subtle.importKey("raw", keyBytes as unknown as BufferSource, { name: "AES-GCM" }, false, ["decrypt"]);
    const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(record.dataIv) as unknown as BufferSource }, key, fromBase64(record.data) as unknown as BufferSource);
    const entries = JSON.parse(new TextDecoder().decode(decrypted));
    if (!Array.isArray(entries) || !entries.every((entry: unknown) => typeof entry === "string")) throw new Error("Invalid vault data");
    return entries as string[];
  }
  async function unlockVault() {
    setVaultStatus("");
    if (!/^\d{6,12}$/.test(vaultPin)) { setVaultStatus("Use a PIN of 6–12 digits."); return; }
    try {
      const raw = localStorage.getItem(vaultStorageKey);
      if (!raw) {
        if (vaultPin !== vaultConfirm) { setVaultStatus("PINs do not match."); return; }
        const phrase = makeRecoveryPhrase();
        await saveVault([], vaultPin, phrase);
        setVaultEntries([]); setVaultUnlocked(true); setRecoveryPhrase(phrase); setRecoveryDisplay(phrase);
        setVaultStatus("Vault created. Write down your recovery phrase before continuing."); return;
      }
      const record = JSON.parse(raw);
      if (record.version === 1) {
        const oldKey = await deriveVaultKey(vaultPin, fromBase64(record.salt));
        const decrypted = await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(record.iv) as unknown as BufferSource }, oldKey, fromBase64(record.data) as unknown as BufferSource);
        const entries = JSON.parse(new TextDecoder().decode(decrypted));
        if (!Array.isArray(entries) || !entries.every((entry: unknown) => typeof entry === "string")) throw new Error("Invalid vault data");
        const phrase = makeRecoveryPhrase(); await saveVault(entries, vaultPin, phrase);
        setVaultEntries(entries); setVaultUnlocked(true); setRecoveryPhrase(phrase); setRecoveryDisplay(phrase);
        setVaultStatus("Existing vault upgraded. Write down your new recovery phrase."); return;
      }
      if (record.version !== 2) throw new Error("Unsupported vault version");
      const pinKey = await deriveSecretKey(vaultPin, fromBase64(record.pinSalt));
      const keyBytes = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(record.pinIv) as unknown as BufferSource }, pinKey, fromBase64(record.pinWrap) as unknown as BufferSource));
      const entries = await readVaultEntries(record, keyBytes);
      setVaultKeyBytes(toBase64(keyBytes)); setVaultEntries(entries); setVaultUnlocked(true); setVaultStatus("Vault unlocked.");
    } catch { setVaultStatus("Could not unlock. Check your PIN. Encrypted data remains unchanged."); }
  }
  async function recoverVault() {
    setVaultStatus("");
    try {
      const raw = localStorage.getItem(vaultStorageKey); if (!raw) throw new Error("No vault found");
      const record = JSON.parse(raw); if (record.version !== 2) throw new Error("Open this older vault with its PIN first to upgrade recovery.");
      const phrase = recoveryInput.trim().toLowerCase().replace(/\s+/g, " ");
      if (phrase.split(" ").length !== 24) throw new Error("Enter all 24 words.");
      const key = await deriveSecretKey(phrase, fromBase64(record.recoverySalt));
      const keyBytes = new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv: fromBase64(record.recoveryIv) as unknown as BufferSource }, key, fromBase64(record.recoveryWrap) as unknown as BufferSource));
      const entries = await readVaultEntries(record, keyBytes);
      setVaultKeyBytes(toBase64(keyBytes)); setVaultEntries(entries); setVaultUnlocked(true); setRecovered(true); setRecoveryInput(""); setVaultMode("pin");
      setVaultStatus("Recovery successful. Set a new PIN and write down the replacement phrase.");
    } catch { setVaultStatus("Recovery failed. Check all 24 words and their order. Your vault is unchanged."); }
  }
  async function addVaultEntry() {
    const value = vaultEntry.trim(); if (!value) return;
    const next = [...vaultEntries, value].slice(-100);
    try { await persistVaultEntries(next); setVaultEntries(next); setVaultEntry(""); setVaultStatus("Saved and encrypted on this device."); }
    catch { setVaultStatus("Could not save this entry."); }
  }
  function lockVault() { setVaultUnlocked(false); setVaultPin(""); setVaultConfirm(""); setVaultEntries([]); setVaultEntry(""); setRecoveryPhrase(""); setRecoveryDisplay(""); setRecoveryInput(""); setVaultKeyBytes(""); setRecovered(false); setVaultMode("pin"); setVaultStatus("Vault locked."); }
  function resetVault() {
    if (!window.confirm("Permanently erase this device's encrypted vault? This cannot be undone.")) return;
    localStorage.removeItem(vaultStorageKey); lockVault(); setVaultExists(false); setVaultStatus("Encrypted vault erased from this device.");
  }

  useEffect(() => {
    const ua = navigator.userAgent || "";
    if (/iPhone|iPad|iPod/i.test(ua)) setPlatform("ios");
    else if (/Android/i.test(ua)) setPlatform("android");
  }, []);

  async function copyNfcLink() {
    try { await navigator.clipboard.writeText(cardUrl); setNfcStatus("Identity link copied. Paste it into an NFC writing app as a URL/URI record."); }
    catch { setNfcStatus("Copy is unavailable. Select the identity URL shown below and copy it."); }
  }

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

  async function saveCardName() {
    const nextName = profileName.trim().replace(/\s+/g, " ").slice(0, 48);
    if (!nextName) { setCardStatus("Enter the name you want displayed on your card."); return; }
    try {
      const response = await fetch("/api/identity-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ displayName: nextName }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update your card.");
      setName(String(result.name).toUpperCase());
      setMemberId(result.memberId);
      setCardUrl(result.cardUrl);
      setCardStatus("ACTIVE — Your card name has been updated.");
    } catch (reason) {
      setCardStatus(reason instanceof Error ? reason.message : "Could not update your card.");
    }
  }

  async function copyId() {
    try {
      await navigator.clipboard.writeText(memberId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {}
  }

  async function changeCardStatus(action: "activate" | "revoke") {
    if (cardBusy) return;
    if (action === "revoke" && !window.confirm("Revoke your XELVYQ membership card? Its public link will stop working.")) return;
    setCardBusy(true);
    try {
      const response = await fetch("/api/identity-card", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not update your card status.");
      if (action === "revoke") {
        setCardStatus("REVOKED — Your public card link is no longer active.");
      } else {
        setMemberId(result.memberId);
        setCardUrl(result.cardUrl);
        setName(String(result.name || name).toUpperCase());
        setProfileName(String(result.name || profileName));
        setCardStatus("ACTIVE — Your email is verified and your XELVYQ membership card is active.");
      }
    } catch (reason) {
      setCardStatus(reason instanceof Error ? reason.message : "Could not update your card status.");
    } finally {
      setCardBusy(false);
    }
  }

  function printCard() {
    window.print();
  }

  return (
    <main className={styles.page}>
      <header className={styles.topbar}>
        <a href="/workspace" className={styles.back}><ArrowLeft size={17} /> Workspace</a>
        <div className={styles.brand}>XELVYQ <b>AI</b></div>
        <span className={styles.topTag}><span /> DIGITAL ID</span>
      </header>

      <section className={styles.intro}>
        <span className={styles.eyebrow}><Sparkles size={14} /> YOUR XELVYQ IDENTITY</span>
        <h1>One identity.<br /><em>Infinite possibility.</em></h1>
        <p>Your personal XELVYQ AI member card. Flip it to explore the secure-design reverse.</p>
      </section>

      <div style={{ maxWidth: 920, margin: "0 auto 18px", textAlign: "right" }}><a href="/identity-card/orders" style={{ color: "#c4afff", textDecoration: "none", fontSize: 13 }}>View physical card orders →</a></div>

      <section className={styles.cardStage} aria-label="Interactive XELVYQ identity card">
        <button type="button" className={styles.flipButton} onClick={() => setFlipped(!flipped)}><RotateCw size={15} /> {flipped ? "Show front" : "Flip card"}</button>
        <div className={styles.perspective}>
          <div className={`${styles.card} ${flipped ? styles.flipped : ""}`}>
            <article className={`${styles.face} ${styles.front}`}>
              <div className={styles.referenceCardTop}>
                <div className={styles.referenceBrand}><div><strong>XELVYQ <b>AI</b></strong><small>IDENTITY CARD</small></div></div>
                <div className={styles.referenceMotto}>CREATE <i>•</i> INNOVATE <i>•</i> INSPIRE</div>
              </div>
              <div className={styles.referenceRule} />
              <div className={styles.referenceBody}>
                <div className={styles.referenceChipColumn}>
                  <div className={styles.referenceChipRow}><div className={styles.chip} aria-label="NFC chip"><i/><i/><i/><i/><i/><i/></div><Wifi className={styles.referenceWaves} size={44} aria-hidden="true" /></div>
                  <span className={styles.referenceTap}>TAP TO OPEN</span>
                </div>
                <div className={styles.referenceDetails}>
                  <small>MEMBER NAME</small><strong className={styles.referenceName}>{name}</strong>
                  <small>MEMBER ID</small><strong className={styles.referenceId}>{memberId}</strong>
                  <small>MEMBERSHIP</small><strong>XELVYQ AI MEMBER</strong>
                  <small>CARD EDITION</small><strong>SUPER PLATINUM</strong>
                </div>
                <div className={styles.referenceQr}><img src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&margin=8&data=${encodeURIComponent(cardUrl)}`} alt="Scan to open XELVYQ identity card" /><span>SCAN TO VERIFY</span></div>
              </div>
              <div className={styles.referenceBottom}><span>POWERED BY XELVYQ AI</span><i /><strong>A GLOBAL AI<br/>ECOSYSTEM</strong></div>
            </article>
            <article className={`${styles.face} ${styles.back}`}>
              <div className={styles.magstripe}/>
              <div className={styles.backContent}>
                <div><span className={styles.eyebrow}>XELVYQ AI / MEMBER NETWORK</span><h2>Identity built<br/>for what’s next.</h2><p>A membership card linked to your XELVYQ AI account. The public profile shows only your chosen display name and member reference.</p></div>
                <div className={styles.qrMock}><div className={styles.qrGrid}>XQ</div><small>PUBLIC PROFILE<br/>QR CODE BELOW</small></div>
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
          <div className={styles.platformSwitch} role="group" aria-label="Choose your phone">
            <button type="button" className={platform === "android" ? styles.platformActive : styles.platformButton} onClick={() => setPlatform("android")}>Android</button>
            <button type="button" className={platform === "ios" ? styles.platformActive : styles.platformButton} onClick={() => setPlatform("ios")}>Apple iPhone</button>
            <button type="button" className={platform === "other" ? styles.platformActive : styles.platformButton} onClick={() => setPlatform("other")}>Other</button>
          </div>
          <div className={styles.nfcActions}>
            {platform !== "ios" && <button type="button" className={styles.primary} onClick={writeNfc}><Wifi size={16}/> Write NFC tag</button>}
            <button type="button" className={styles.secondary} onClick={() => { void copyNfcLink(); }}><Copy size={16}/> Copy NFC link</button>
          </div>
          {nfcStatus && <p className={styles.nfcStatus} role="status">{nfcStatus}</p>}
          <div className={styles.platformGuide}>
            {platform === "android" ? <div><strong>Android setup</strong><ol><li>Open this page in Chrome on an NFC-enabled Android phone.</li><li>Tap Write NFC tag and hold a blank tag near the phone when prompted.</li><li>After writing, tap the tag with a compatible phone to open your XELVYQ identity page.</li></ol><p>Web NFC requires HTTPS, a supported Chrome version and NFC permission. If unavailable, use an NFC writing app and the copied URL.</p></div> : platform === "ios" ? <div><strong>Apple iPhone setup</strong><ol><li>Copy the XELVYQ identity link.</li><li>Open an NFC writing app such as NFC Tools. Choose Write → Add a URL/URI record.</li><li>Paste the link, tap Write, and hold a blank NFC tag near the iPhone.</li><li>To use it, tap the programmed tag with a compatible iPhone; the notification opens the XELVYQ page.</li></ol><p>iPhone browsers do not support the Web NFC write API, so writing is done through an NFC app. Supported iPhones can read standard URL tags.</p></div> : <div><strong>Universal NFC setup</strong><p>Use an NFC writing app to save the identity link below as a standard URL/URI record. Most modern NFC-enabled Android phones and supported iPhones can tap the tag to open the page.</p></div>}
          </div>
          <div className={styles.nfcLink}><span>IDENTITY URL</span><code>{cardUrl}</code><button type="button" onClick={() => { void copyNfcLink(); }} aria-label="Copy identity URL"><Copy size={14}/></button></div>
          <p className={styles.nfcNote}>Use a blank NFC NTAG213 or NTAG215 card/sticker. The tag stores only a public URL; it does not verify identity, sign users in, or grant secure access.</p>
        </div>
      </section>

      <section className={styles.vaultPanel}>
        <div className={styles.vaultHeader}>
          <div><span className={styles.eyebrow}><ShieldCheck size={14}/> XELVYQ PRIVATE VAULT</span><h2>Your personal space. PIN protected.</h2><p>Save private notes in an encrypted vault on this device. Your PIN is never stored.</p></div>
          <div className={styles.qrCard}><img src={"https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=8&data=" + encodeURIComponent(cardUrl)} alt="QR code for public XELVYQ identity card"/><small>PUBLIC ID LINK</small></div>
        </div>
        {!vaultUnlocked ? <div>
          {vaultExists && <div className={styles.platformSwitch} role="group" aria-label="Vault access method">
            <button type="button" className={vaultMode === "pin" ? styles.platformActive : styles.platformButton} onClick={() => setVaultMode("pin")}>Use PIN</button>
            <button type="button" className={vaultMode === "recovery" ? styles.platformActive : styles.platformButton} onClick={() => setVaultMode("recovery")}>Recover with phrase</button>
          </div>}
          {vaultMode === "pin" ? <div className={styles.vaultForm}>
            <label>{vaultExists ? "Enter your 6–12 digit PIN" : "Create a 6–12 digit PIN"}<input type="password" inputMode="numeric" autoComplete="off" maxLength={12} value={vaultPin} onChange={event => setVaultPin(event.target.value)} placeholder="••••••"/></label>
            {!vaultExists && <label>Confirm PIN<input type="password" inputMode="numeric" autoComplete="off" maxLength={12} value={vaultConfirm} onChange={event => setVaultConfirm(event.target.value)} placeholder="Repeat your PIN"/></label>}
            <button type="button" className={styles.primary} onClick={() => { void unlockVault(); }}>{vaultExists ? "Unlock vault" : "Create secure vault"}</button>
          </div> : <div className={styles.vaultForm}>
            <label style={{gridColumn:"1 / -1"}}>Enter your 24-word recovery phrase<textarea rows={4} autoComplete="off" spellCheck={false} value={recoveryInput} onChange={event => setRecoveryInput(event.target.value)} placeholder="Type the 24 words from your paper backup, in order."/></label>
            <button type="button" className={styles.primary} onClick={() => { void recoverVault(); }}>Recover vault</button>
            <p style={{gridColumn:"1 / -1"}} className={styles.vaultFine}>Use the physical paper copy. The phrase is checked locally and is not uploaded or saved.</p>
          </div>}
        </div> : <div className={styles.vaultForm}>
          <label>Private note / personal information<textarea value={vaultEntry} onChange={event => setVaultEntry(event.target.value)} placeholder="Add a private note. Avoid storing passwords, bank details or government ID numbers." rows={3}/></label>
          {recoveryDisplay && <div className={styles.recoveryNotice}>
            <strong>IMPORTANT — WRITE THIS DOWN NOW</strong>
            <p>Your one-time recovery phrase. Store it on paper in a physically secure place. Do not put it in Notes, screenshots, email, cloud storage or messages. XELVYQ cannot retrieve it for you.</p>
            <code>{recoveryDisplay}</code>
            <button type="button" className={styles.secondary} onClick={() => { setRecoveryDisplay(""); setVaultStatus("Recovery phrase hidden. Keep your paper copy somewhere secure. If it is lost and you forget your PIN, the vault cannot be recovered."); }}>I have written it down — hide phrase</button>
          </div>}
          {recovered && <div className={styles.recoveryBox}>
            <strong>Set a new PIN after recovery</strong>
            <label>New 6–12 digit PIN<input type="password" inputMode="numeric" maxLength={12} value={vaultPin} onChange={event => setVaultPin(event.target.value)} placeholder="New PIN"/></label>
            <button type="button" className={styles.secondary} onClick={async () => {
              if (!/^\d{6,12}$/.test(vaultPin)) { setVaultStatus("Choose a new PIN of 6–12 digits."); return; }
              const phrase = makeRecoveryPhrase();
              await saveVault(vaultEntries, vaultPin, phrase);
              setRecoveryPhrase(phrase); setRecoveryDisplay(phrase); setRecovered(false);
              setVaultStatus("New PIN saved. Write down your new recovery phrase.");
            }}>Save new PIN</button>
          </div>}
          <div className={styles.vaultButtons}><button type="button" className={styles.primary} onClick={() => { void addVaultEntry(); }}>Encrypt & save</button><button type="button" className={styles.secondary} onClick={lockVault}>Lock vault</button><button type="button" className={styles.secondary} onClick={resetVault}>Erase vault</button></div>
          <div className={styles.vaultEntries}>{vaultEntries.length ? vaultEntries.map((entry,index) => <p key={index}>{entry}</p>) : <p>Your vault is empty. Add your first private note above.</p>}</div>
        </div>}
        {vaultStatus && <p className={styles.vaultStatus} role="status">{vaultStatus}</p>}
        <p className={styles.vaultFine}>AES-256-GCM encryption with PIN- and recovery-phrase-derived keys (PBKDF2-SHA-256, 310,000 iterations). Keep the recovery phrase on paper only. If you forget the PIN and lose the phrase, recovery is impossible. Vault data stays in this browser's local storage and is not synced or backed up. Clearing browser data or losing this device can permanently erase it. This is a device-local prototype, not a professionally audited password manager. The QR code contains only your public identity URL—never your PIN or private data.</p>
      </section>

      <section className={styles.actions}>
        <div className={styles.memberRef}><span>YOUR MEMBER REFERENCE</span><strong>{memberId}</strong>{cardStatus && <small className={styles.vaultStatus} role="status">{cardStatus}</small>}</div>
        <button type="button" className={styles.secondary} onClick={copyId}>{copied ? <Check size={16}/> : <Copy size={16}/>} {copied ? "Copied" : "Copy ID"}</button>
        {authState === "signed_out" ? <a className={styles.primary} href="/login?next=%2Fidentity-card">Sign in to activate</a> : authState === "checking" ? <button type="button" className={styles.secondary} disabled>Checking account…</button> : cardStatus.includes("ACTIVE") ? <button type="button" className={styles.secondary} disabled={cardBusy} onClick={() => { void changeCardStatus("revoke"); }}>{cardBusy ? "Updating…" : "Revoke card"}</button> : <button type="button" className={styles.primary} disabled={cardBusy} onClick={() => { void changeCardStatus("activate"); }}>{cardBusy ? "Updating…" : cardStatus.includes("REVOKED") ? "Reactivate card" : "Activate card"}</button>}
        <button type="button" className={styles.primary} onClick={printCard}><Download size={16}/> Save / Print card</button>
      </section>
      <section className={styles.vaultPanel}>
        <span className={styles.eyebrow}>APPLICANT PROFILE</span>
        <h2>Make this card yours.</h2>
        <p>Enter the name you want shown on your public member card. XELVYQ generates your member reference automatically from your account.</p>
        <div className={styles.vaultForm}>
          <label>Cardholder name<input value={profileName} maxLength={48} onChange={event => setProfileName(event.target.value)} placeholder="Your name"/></label>
          <button type="button" className={styles.primary} onClick={() => { void saveCardName(); }}>Save card name</button>
        </div>
        {cardStatus && <p className={styles.vaultStatus} role="status">{cardStatus}</p>}
        <div className={styles.nfcLink}><span>PERSONAL CARD LINK</span><code>{cardUrl}</code><button type="button" onClick={() => { void navigator.clipboard.writeText(cardUrl).then(() => setCardStatus("Personal card link copied.")); }} aria-label="Copy personal card link"><Copy size={14}/></button></div>
      </section>
      <p className={styles.disclaimer}><ShieldCheck size={14}/> Digital membership concept only. It is not a government ID, payment card, access credential, or independently verified identity. NFC only opens the public profile URL; it does not authenticate the holder.</p>
      <footer className={styles.footer}><span>XELVYQ AI</span><span>Think beyond. Build what’s next.</span></footer>
    </main>
  );
}
