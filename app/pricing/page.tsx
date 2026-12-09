"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Sparkles, ShieldCheck, LockKeyhole } from "lucide-react";

type Plan = "free" | "plus" | "pro";

const plans = [
  {
    id: "free" as const,
    name: "Free",
    monthly: 0,
    yearly: 0,
    description: "A useful everyday AI companion.",
    features: ["General AI chat", "Basic file and image uploads", "Limited web research", "Standard response priority", "Browser-based chat history"],
    cta: "Continue with Free",
  },
  {
    id: "plus" as const,
    name: "XELVYQ Plus",
    monthly: 499,
    yearly: 4990,
    description: "More room for work, learning and research.",
    features: ["Everything in Free", "Higher message allowance", "Expanded web research", "Advanced document analysis", "Larger file allowance", "Longer conversation context", "Priority response queue"],
    cta: "Choose Plus",
    popular: true,
  },
  {
    id: "pro" as const,
    name: "XELVYQ Pro",
    monthly: 1499,
    yearly: 14990,
    description: "More capacity for demanding workflows.",
    features: ["Everything in Plus", "Highest message allowance", "Extended research allowance", "Advanced data analysis", "Largest available context", "Highest response priority", "Early access to eligible features"],
    cta: "Choose Pro",
  },
];

export default function PricingPage() {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [selected, setSelected] = useState<Plan>("free");
  const [notice, setNotice] = useState("Free access is available now. Paid checkout will open once secure billing and accounts are configured.");

  function choose(plan: Plan) {
    setSelected(plan);
    if (plan === "free") {
      setNotice("Free plan selected. Paid features remain locked until a verified subscription is active.");
      return;
    }
    setNotice("Paid checkout is not connected yet. No payment has been taken and no paid features have been unlocked.");
  }

  return (
    <main className="pricing-page">
      <header className="pricing-topbar">
        <Link href="/" className="pricing-back"><ArrowLeft size={16} /> Back to chat</Link>
        <div className="pricing-brand"><span>X</span> XELVYQ AI</div>
        <span className="pricing-secure"><ShieldCheck size={14} /> Secure plans</span>
      </header>

      <section className="pricing-hero">
        <div className="pricing-eyebrow"><Sparkles size={13} /> SIMPLE, FLEXIBLE ACCESS</div>
        <h1>Choose how far<br /><span>you want to go.</span></h1>
        <p>Start free. Upgrade when you need more power. Choose the plan that fits your work.</p>
        <div className="billing-switch" role="group" aria-label="Billing period">
          <button type="button" className={billing === "monthly" ? "active" : ""} onClick={() => setBilling("monthly")}>Monthly</button>
          <button type="button" className={billing === "yearly" ? "active" : ""} onClick={() => setBilling("yearly")}>Yearly <span>2 months free</span></button>
        </div>
      </section>

      <section className="pricing-grid" aria-label="Subscription plans">
        {plans.map((plan) => {
          const amount = billing === "monthly" ? plan.monthly : plan.yearly;
          return (
            <article className={`pricing-card ${plan.popular ? "featured" : ""} ${selected === plan.id ? "selected" : ""}`} key={plan.id}>
              {plan.popular && <div className="pricing-popular">MOST POPULAR</div>}
              <div className="pricing-plan-name">{plan.name}</div>
              <p className="pricing-description">{plan.description}</p>
              <div className="pricing-price"><strong>₹{amount.toLocaleString("en-IN")}</strong><span>/{billing === "monthly" ? "month" : "year"}</span></div>
              {billing === "yearly" && plan.monthly > 0 && <div className="pricing-saving">Save 2 months compared with monthly billing</div>}
              <button type="button" className={`pricing-cta ${plan.popular ? "primary" : ""}`} onClick={() => choose(plan.id)}>{plan.cta}</button>
              <div className="pricing-includes">INCLUDED FEATURES</div>
              <ul>{plan.features.map((feature) => <li key={feature}><Check size={15} />{feature}</li>)}</ul>
              {selected === plan.id && <div className="selected-plan"><Check size={13} /> Selected</div>}
            </article>
          );
        })}
      </section>

      <div className="pricing-notice" role="status"><LockKeyhole size={16} /><span>{notice}</span></div>
      <p className="pricing-footnote">Prices are proposed launch pricing and may change before checkout is enabled. Paid access will only activate after server-verified payment and an active subscription. Taxes may apply.</p>
      <footer className="pricing-footer"><Link href="/privacy">Privacy</Link><span>·</span><span>Built for thoughtful work.</span></footer>
    </main>
  );
}
