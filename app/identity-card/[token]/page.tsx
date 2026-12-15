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
  const [orderForm, setOrderForm] = useState({ name: "", email: "", phone: "", address1: "", address2: "", city: "", state: "", pincode: "" });
  const [orderBusy, setOrderBusy] = useState(false);
  const [orderStatus, setOrderStatus] = useState("");
  const [orderReference, setOrderReference] = useState("");

  function updateOrderField(field: keyof typeof orderForm, value: string) {
    setOrderForm(current => ({ ...current, [field]: value }));
  }

  async function orderPhysicalCard(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setOrderBusy(true);
    setOrderStatus("Preparing secure checkout…");
    setOrderReference("");
    try {
      const scriptReady = Boolean((window as any).Razorpay);
      if (!scriptReady) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Could not load secure payment checkout. Please check your connection and retry."));
          document.body.appendChild(script);
        });
      }
      const response = await fetch("/api/identity-card/order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...orderForm, token }),
      });
      const order = await response.json();
      if (!response.ok) throw new Error(order.error || "Could not create your order.");
      const RazorpayCheckout = (window as any).Razorpay;
      if (!RazorpayCheckout) throw new Error("Secure checkout did not load. Please try again.");
      const checkout = new RazorpayCheckout({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: order.name,
        description: order.description,
        order_id: order.orderId,
        prefill: order.prefill,
        theme: { color: "#8060d8" },
        modal: { ondismiss: () => { setOrderBusy(false); setOrderStatus("Checkout closed. No order was confirmed."); } },
        handler: async (payment: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
          setOrderStatus("Payment received. Verifying with Razorpay…");
          try {
            const verification = await fetch("/api/identity-card/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                token,
                orderId: payment.razorpay_order_id,
                paymentId: payment.razorpay_payment_id,
                signature: payment.razorpay_signature,
              }),
            });
            const result = await verification.json();
            if (!verification.ok) throw new Error(result.error || "Payment verification failed.");
            setOrderReference(result.orderId);
            setOrderStatus("PAYMENT CONFIRMED — " + result.message);
          } catch (reason) {
            setOrderStatus(reason instanceof Error ? reason.message : "Payment verification is pending. Please contact XELVYQ support with your payment ID.");
          } finally {
            setOrderBusy(false);
          }
        },
      });
      checkout.open();
      setOrderStatus("Complete payment in the secure Razorpay window.");
    } catch (reason) {
      setOrderStatus(reason instanceof Error ? reason.message : "Could not start checkout.");
      setOrderBusy(false);
    }
  }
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
      <section className={styles.orderPanel} id="order-physical-card">
        <div className={styles.orderHeading}>
          <span className={styles.eyebrow}>YOUR DIGITAL ID, IN YOUR HANDS</span>
          <h2>Order your physical NFC card.</h2>
          <p>Get your XELVYQ AI identity card programmed with your personal card link. Tap it with a compatible phone to open your digital member profile.</p>
          <div className={styles.orderPrice}>₹199 <span>one-time · India delivery included</span></div>
        </div>
        {orderStatus.includes("PAYMENT CONFIRMED") ? (
          <div className={styles.orderSuccess}>
            <strong>Payment confirmed</strong>
            <p>{orderStatus}</p>
            {orderReference && <small>Razorpay order reference: {orderReference}</small>}
            <p>Keep this reference for support. Dispatch is arranged by the XELVYQ team after payment review.</p>
          </div>
        ) : (
          <form className={styles.orderForm} onSubmit={orderPhysicalCard}>
            <label>Full name<input required maxLength={80} autoComplete="name" value={orderForm.name || profile.name} onChange={event => updateOrderField("name", event.target.value)} /></label>
            <label>Email address<input required type="email" maxLength={120} autoComplete="email" value={orderForm.email} onChange={event => updateOrderField("email", event.target.value)} placeholder="you@example.com" /></label>
            <label>Mobile number (India)<input required type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength={10} autoComplete="tel-national" value={orderForm.phone} onChange={event => updateOrderField("phone", event.target.value.replace(/\D/g, "").slice(0,10))} placeholder="10-digit mobile number" /></label>
            <label>Address line 1<input required maxLength={120} autoComplete="address-line1" value={orderForm.address1} onChange={event => updateOrderField("address1", event.target.value)} placeholder="House / flat, street" /></label>
            <label>Address line 2 (optional)<input maxLength={120} autoComplete="address-line2" value={orderForm.address2} onChange={event => updateOrderField("address2", event.target.value)} placeholder="Area / landmark" /></label>
            <label>City<input required maxLength={60} autoComplete="address-level2" value={orderForm.city} onChange={event => updateOrderField("city", event.target.value)} /></label>
            <label>State<input required maxLength={60} autoComplete="address-level1" value={orderForm.state} onChange={event => updateOrderField("state", event.target.value)} /></label>
            <label>PIN code<input required inputMode="numeric" pattern="[0-9]{6}" maxLength={6} autoComplete="postal-code" value={orderForm.pincode} onChange={event => updateOrderField("pincode", event.target.value.replace(/\D/g, "").slice(0,6))} /></label>
            <div className={styles.orderTotal}><span>Physical NFC card + delivery within India</span><strong>₹199</strong></div>
            <button type="submit" className={styles.orderButton} disabled={orderBusy}>{orderBusy ? "Opening secure checkout…" : "Continue to secure payment · ₹199"}</button>
            <p className={styles.orderFine}>You will review and approve the payment in Razorpay checkout. Your address is sent securely to Razorpay with the order so the XELVYQ team can arrange delivery. International delivery is not included in this offer.</p>
          </form>
        )}
        {orderStatus && !orderStatus.includes("PAYMENT CONFIRMED") && <p className={styles.orderStatus} role="status">{orderStatus}</p>}
      </section>
    </>}
    <p className={styles.disclaimer}><ShieldCheck size={14}/> Digital membership card only. Not a government ID, financial card or independently verified identity document.</p>
    <footer className={styles.footer}><span>XELVYQ AI</span><span><Globe2 size={12}/> Think beyond. Build what’s next.</span></footer>
  </main>;
}
