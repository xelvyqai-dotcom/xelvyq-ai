"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Sparkles, ShieldCheck, LockKeyhole, Image, Code2, Palette, FileSearch, Database } from "lucide-react";

type Plan = "free" | "plus" | "pro";

const plans = [
  {
    id: "free" as const,
    name: "Free",
    monthly: 0,
    yearly: 0,
    description: "Explore AI and build everyday skills.",
    features: ["General AI chat", "Basic coding questions and prompt help", "Basic file and image uploads", "Limited web research", "Browser-based chat history"],
    cta: "Continue with Free",
  },
  {
    id: "plus" as const,
    name: "XELVYQ Plus",
    monthly: 499,
    yearly: 4990,
    description: "Create, code and research with more capacity.",
    features: ["Everything in Free", "Expanded coding, debugging and code explanations", "Image generation credits", "Logo and brand-concept generation", "Advanced document analysis", "Expanded web research and longer context", "Higher usage limits"],
    cta: "Choose Plus",
    popular: true,
  },
  {
    id: "pro" as const,
    name: "XELVYQ Pro",
    monthly: 1499,
    yearly: 14990,
    description: "A fuller creative and technical workspace.",
    features: ["Everything in Plus", "Higher image and logo generation allowance", "Advanced coding and project architecture help", "Code review, refactoring and debugging workflows", "Advanced data and document analysis", "Highest research and usage allowances", "Priority access to eligible new tools"],
    cta: "Choose Pro",
  },
];

const plannedTools = [
  { icon: Code2, title: "Coding studio", detail: "Generate code, explain errors, debug, refactor and plan complete projects." },
  { icon: Image, title: "AI image generator", detail: "Create original images from text prompts with adjustable styles and aspect ratios." },
  { icon: Palette, title: "Logo and brand studio", detail: "Generate logo concepts, brand directions, colour palettes and identity assets." },
  { icon: FileSearch, title: "Document intelligence", detail: "Understand, summarize and extract useful information from uploaded files." },
  { icon: Database, title: "Advanced analysis", detail: "Work through datasets, tables and structured information." },
];

export default function PricingPage() {
  const [billing, setBilling] = useState<"monthly" | "yearly">("monthly");
  const [selected, setSelected] = useState<Plan>("free");
  const [notice, setNotice] = useState("Free chat is available now. The additional creative and advanced tools are planned and will activate only after their engines and secure billing are integrated.");

  function choose(plan: Plan) {
    setSelected(plan);
    if (plan === "free") {
      setNotice("Free plan selected. Basic AI chat and current upload features remain available.");
      return;
    }
    setNotice("Plan preference saved on this page only. Checkout and paid feature unlocking are not live yet; no payment has been taken.");
  }

  return (
    <main className="pricing-page">
      <header className="pricing-topbar">
        <Link href="/" className="pricing-back"><ArrowLeft size={16} /> Back to chat</Link>
        <div className="pricing-brand"><span>X</span> XELVYQ AI</div>
        <span className="pricing-secure"><ShieldCheck size={14} /> Secure plans</span>
      </header>

      <section className="pricing-hero">
        <div className="pricing-eyebrow"><Sparkles size={13} /> ONE AI WORKSPACE, MORE WAYS TO CREATE</div>
        <h1>Choose how far<br /><span>you want to go.</span></h1>
        <p>Chat, code, research and create. Start free, then choose more capacity and creative tools as they become available.</p>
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
              <div className="pricing-includes">PROPOSED PLAN FEATURES</div>
              <ul>{plan.features.map((feature) => <li key={feature}><Check size={15} />{feature}</li>)}</ul>
              {selected === plan.id && <div className="selected-plan"><Check size={13} /> Selected</div>}
            </article>
          );
        })}
      </section>

      <section className="pricing-tools">
        <div className="pricing-tools-heading"><span>THE XELVYQ TOOLKIT</span><h2>More than a chat window.</h2><p>These are the capabilities planned for the subscription tiers.</p></div>
        <div className="pricing-tools-grid">
          {plannedTools.map(({ icon: Icon, title, detail }) => <article className="pricing-tool" key={title}><span className="pricing-tool-icon"><Icon size={18} /></span><div><strong>{title}</strong><p>{detail}</p></div><span className="pricing-tool-status">Planned</span></article>)}
        </div>
      </section>

      <div className="pricing-notice" role="status"><LockKeyhole size={16} /><span>{notice}</span></div>
      <p className="pricing-footnote">Prices and feature allowances are proposals, not an active commercial offer. Image and logo generation, account-based entitlements and paid checkout are not live yet. No paid feature is unlocked by selecting a plan. Features will be enabled only after provider integration, testing and verified subscription activation. Taxes may apply.</p>
      <footer className="pricing-footer"><Link href="/privacy">Privacy</Link><span>·</span><span>Built for thoughtful work.</span></footer>
    </main>
  );
}
