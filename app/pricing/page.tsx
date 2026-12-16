"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

const plans = [
  { name: "Free", price: "₹0", detail: "A simple way to get started.", features: ["Core AI chat", "Basic writing and ideas"], featured: false },
  { name: "Pro", key: "pro", price: "₹499", detail: "More room for everyday work.", features: ["500 AI messages per month", "Advanced AI workspace tools", "Research and file assistance", "Priority support when available"], featured: true },
  { name: "Ultra", key: "ultra", price: "₹999", detail: "For ambitious, high-volume creators.", features: ["2,000 AI messages per month", "Expanded AI workspace features", "Higher usage allowance", "Early access to eligible features"], featured: false },
];

declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open: () => void }; } }

export default function PricingPage() {
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [needsSignIn, setNeedsSignIn] = useState(false);
  const [email, setEmail] = useState("");
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const authStatus = params.get("auth");
    if (authStatus === "verified") {
      setNeedsSignIn(false);
      setMessage("Email verified and you are signed in. You can now choose Pro or Ultra.");
      window.history.replaceState({}, "", window.location.pathname);
    } else if (authStatus === "failed") {
      setNeedsSignIn(true);
      setMessage("That verification link could not be completed. It may have expired. Request a fresh sign-in email and open the newest link.");
      window.history.replaceState({}, "", window.location.pathname);
    } else if (authStatus === "config-error") {
      setNeedsSignIn(true);
      setMessage("Sign-in is temporarily unavailable because authentication is not configured. Please contact support.");
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);
  async function sendSignInLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (authLoading) return;
    setAuthLoading(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: {
          shouldCreateUser: true,
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/pricing`,
        },
      });
      if (error) throw error;
      setMessage("Check your email and open the secure sign-in link. You can return here to subscribe.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "We couldn't send the sign-in link. Please try again.");
    } finally {
      setAuthLoading(false);
    }
  }

  async function signInWithGoogle() {
    setAuthLoading(true);
    setMessage("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: window.location.origin + "/auth/callback?next=%2Fpricing" },
      });
      if (error) throw error;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Google sign-in could not be started. Please try again.");
      setAuthLoading(false);
    }
  }

  async function subscribe(plan: "pro" | "ultra") {
    if (loading) return;
    setLoading(plan); setMessage("");
    try {
      const response = await fetch("/api/billing/subscribe", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) });
      const data = await response.json().catch(() => ({} as { error?: string; keyId?: string; subscriptionId?: string }));
      if (response.ok && (!data.keyId || !data.subscriptionId)) throw new Error("Checkout setup returned incomplete payment details. Please contact support.");
      if (response.status === 401) { setNeedsSignIn(true); setMessage("Create your free account or sign in to continue to secure checkout."); return; }
      if (!response.ok) throw new Error(data.error || "Checkout could not be started.");
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script"); script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve(); script.onerror = () => reject(new Error("Secure checkout could not load. Please try again."));
          document.body.appendChild(script);
        });
      }
      if (!window.Razorpay) throw new Error("Secure checkout is unavailable.");
      const checkout = new window.Razorpay({
        key: data.keyId, subscription_id: data.subscriptionId, name: "XELVYQ AI",
        description: plan === "pro" ? "Pro membership · ₹499/month" : "Ultra membership · ₹999/month",
        theme: { color: "#b99a63" },
        handler: async (result: Record<string, string>) => {
          const verified = await fetch("/api/billing/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(result) });
          const confirmation = await verified.json();
          setMessage(verified.ok ? "Your payment authorisation is verified. Membership status: " + confirmation.status + "." : (confirmation.error || "We are checking your payment. Please refresh shortly."));
        },
        modal: { ondismiss: () => setMessage("Checkout closed. No membership was activated.") },
      });
      checkout.open();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Something went wrong."); }
    finally { setLoading(null); }
  }

  return (
    <main className="pricing-page">
      <header className="pricing-top"><Link href="/" className="pricing-brand"><span>X</span> XELVYQ AI</Link><Link href="/" className="pricing-back">← Back to workspace</Link></header>
      <section className="pricing-hero"><div className="pricing-eyebrow">MEMBERSHIP · XELVYQ AI</div><h1>Choose your next<br/><span>level of possibility.</span></h1><p>Start with the essentials. Upgrade when your ideas need more room.</p></section>
      <section className="pricing-grid" aria-label="Subscription plans">
        {plans.map((plan) => <article className={`pricing-card ${plan.featured ? "pricing-featured" : ""}`} key={plan.name}>
          {plan.featured && <div className="pricing-popular">MOST POPULAR</div>}
          <div className="pricing-plan-name">{plan.name}</div><div className="pricing-price">{plan.price}<span> / month</span></div>
          <p className="pricing-detail">{plan.detail}</p><ul>{plan.features.map((feature) => <li key={feature}><span>✓</span>{feature}</li>)}</ul>
          {plan.name === "Free" ? <Link className="pricing-action" href="/">Continue with Free</Link> : <button className="pricing-action" type="button" disabled={loading !== null} onClick={() => subscribe(plan.key as "pro" | "ultra")}>{loading === plan.key ? "Preparing secure checkout…" : "Subscribe to " + plan.name}</button>}
        </article>)}
      </section>
      {needsSignIn && <div className="pricing-auth">
        <div><strong>Create your account or sign in</strong><p>We’ll email you a secure link. No password needed.</p></div>
        <button className="pricing-action" type="button" disabled={authLoading} onClick={() => void signInWithGoogle()}>{authLoading ? "Connecting…" : "Continue with Google"}</button>
        <p className="pricing-notice">Or use email</p>
        <form onSubmit={sendSignInLink}>
        <form onSubmit={sendSignInLink}>
        <label htmlFor="pricing-email">Email address</label>
        <input id="pricing-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" />
        <button className="pricing-action" type="submit" disabled={authLoading}>{authLoading ? "Sending secure link…" : "Continue with email"}</button>
        </form>
      </div>}
      {message && <p role="status" aria-live="polite" className="pricing-notice">{message}</p>}
      <p className="pricing-notice">Paid plans renew monthly through Razorpay. You will review and authorise recurring billing in secure checkout before any charge. Manage or cancel subscriptions through your account/support process.</p>
      <footer className="pricing-footer">© {new Date().getFullYear()} XELVYQ AI · <Link href="/privacy">Privacy</Link></footer>
    </main>
  );
}
