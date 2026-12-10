"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Sparkles, ShieldCheck, LockKeyhole, Image, Code2, Palette, FileSearch, Database } from "lucide-react";

type Plan = "basic" | "pro" | "ultra";
declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (event: string, callback: (response: unknown) => void) => void };
  }
}

const plans = [
  { id: "basic" as const, name: "XELVYQ Basic", monthly: 299, description: "Get more from your everyday AI workspace.", features: ["Everything in Free", "Higher chat allowance", "Basic research and file analysis", "7-day free trial, then ₹299/month"], trial: true },
  { id: "pro" as const, name: "XELVYQ Pro", monthly: 499, description: "Create, code and research with more capacity.", features: ["Everything in Basic", "Expanded coding and research", "More document analysis", "Higher usage limits"], popular: true },
  { id: "ultra" as const, name: "XELVYQ Ultra", monthly: 999, description: "A fuller creative and technical workspace.", features: ["Everything in Pro", "Highest available usage allowance", "Advanced project and analysis workflows", "Priority access to eligible new tools"] },
];

const plannedTools = [
  { icon: Code2, title: "Coding studio", detail: "Generate code, explain errors, debug, refactor and plan complete projects." },
  { icon: Image, title: "AI image generator", detail: "Create original images from text prompts with adjustable styles and aspect ratios." },
  { icon: Palette, title: "Logo and brand studio", detail: "Generate logo concepts, brand directions, colour palettes and identity assets." },
  { icon: FileSearch, title: "Document intelligence", detail: "Understand, summarize and extract useful information from uploaded files." },
  { icon: Database, title: "Advanced analysis", detail: "Work through datasets, tables and structured information." },
];

export default function PricingPage() {
  const [notice, setNotice] = useState("Choose a plan to continue to secure Razorpay checkout. Basic includes a 7-day trial, then ₹299/month.");
  const [busy, setBusy] = useState<Plan | null>(null);

  async function choose(plan: Plan) {
    setBusy(plan);
    setNotice("Preparing secure checkout…");
    try {
      const response = await fetch("/api/billing/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Checkout could not be started.");
      if (!window.Razorpay) {
        await new Promise<void>((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://checkout.razorpay.com/v1/checkout.js";
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Secure checkout could not be loaded. Please try again."));
          document.body.appendChild(script);
        });
      }
      if (!window.Razorpay) throw new Error("Secure checkout is unavailable. Please refresh and try again.");

      const checkout = new window.Razorpay({
        key: data.keyId,
        subscription_id: data.subscriptionId,
        name: "XELVYQ AI",
        description: plan === "basic" ? "Basic — 7-day trial, then ₹299/month" : `${plan.toUpperCase()} — ₹${data.amount}/month`,
        prefill: { email: data.customerEmail },
        notes: { plan },
        theme: { color: "#b49aff" },
        handler: async (payment: any) => {
          try {
            const verified = await fetch("/api/billing/verify", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(payment),
            });
            const result = await verified.json();
            if (!verified.ok || !result.verified) throw new Error(result.error || "Payment verification is pending.");
            setNotice(result.status === "authenticated"
              ? "Your subscription is authorised. Basic trial access runs for 7 days; the ₹299 monthly billing begins after the trial."
              : "Your subscription has been verified. Your plan status is being updated.");
          } catch (error) {
            setNotice(error instanceof Error ? error.message : "Payment verification is pending. Please do not pay again; contact support.");
          } finally {
            setBusy(null);
          }
        },
        modal: { ondismiss: () => { setBusy(null); setNotice("Checkout closed. No subscription was confirmed."); } },
      });
      checkout.on("payment.failed", () => {
        setBusy(null);
        setNotice("The authorisation payment failed. No paid membership was activated. Please try again.");
      });
      checkout.open();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Checkout could not be started.");
      setBusy(null);
    }
  }

  return (
    <main className="pricing-page">
      <header className="pricing-topbar">
        <Link href="/" className="pricing-back"><ArrowLeft size={16} /> Back to chat</Link>
        <div className="pricing-brand"><span>X</span> XELVYQ AI</div>
        <span className="pricing-secure"><ShieldCheck size={14} /> Secure Razorpay checkout</span>
      </header>
      <section className="pricing-hero">
        <div className="pricing-eyebrow"><Sparkles size={13} /> ONE AI WORKSPACE, MORE WAYS TO CREATE</div>
        <h1>Choose how far<br /><span>you want to go.</span></h1>
        <p>Start with Basic, or choose a higher membership. Payments are processed securely by Razorpay.</p>
      </section>
      <section className="pricing-grid" aria-label="Subscription plans">
        {plans.map((plan) => (
          <article className={`pricing-card ${plan.popular ? "featured" : ""}`} key={plan.id}>
            {plan.popular && <div className="pricing-popular">POPULAR</div>}
            <div className="pricing-plan-name">{plan.name}</div>
            <p className="pricing-description">{plan.description}</p>
            <div className="pricing-price"><strong>₹{plan.monthly.toLocaleString("en-IN")}</strong><span>/month</span></div>
            {plan.trial && <div className="pricing-saving">7 days free, then ₹299/month</div>}
            <button type="button" className={`pricing-cta ${plan.popular ? "primary" : ""}`} disabled={busy !== null} onClick={() => choose(plan.id)}>
              {busy === plan.id ? "Preparing…" : "Continue to checkout"}
            </button>
            <div className="pricing-includes">PLAN INCLUDES</div>
            <ul>{plan.features.map((feature) => <li key={feature}><Check size={15} />{feature}</li>)}</ul>
          </article>
        ))}
      </section>
      <section className="pricing-tools">
        <div className="pricing-tools-heading"><span>THE XELVYQ TOOLKIT</span><h2>More than a chat window.</h2><p>Some advanced tools are still being integrated and will be labelled when available.</p></div>
        <div className="pricing-tools-grid">
          {plannedTools.map(({ icon: Icon, title, detail }) => <article className="pricing-tool" key={title}><span className="pricing-tool-icon"><Icon size={18} /></span><div><strong>{title}</strong><p>{detail}</p></div><span className="pricing-tool-status">In rollout</span></article>)}
        </div>
      </section>
      <div className="pricing-notice" role="status"><LockKeyhole size={16} /><span>{notice}</span></div>
      <p className="pricing-footnote">For Basic, the first recurring ₹299 monthly charge is scheduled after the 7-day trial. Razorpay may require an authorisation/mandate step at checkout. The exact authorisation amount and supported payment methods are shown by Razorpay before confirmation. Cancel before the trial ends to avoid the first recurring charge. Taxes may apply.</p>
      <footer className="pricing-footer"><Link href="/privacy">Privacy</Link><span>·</span><span>Built for thoughtful work.</span></footer>
    </main>
  );
}
