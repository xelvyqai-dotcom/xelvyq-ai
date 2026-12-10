import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Plans & pricing",
  description: "Explore XELVYQ AI membership plans.",
  alternates: { canonical: "/pricing" },
};

const plans = [
  { name: "Free", price: "₹0", detail: "A simple way to get started.", features: ["10 AI messages per day", "Core AI chat", "Basic writing and ideas"], featured: false },
  { name: "Pro", price: "₹499", detail: "More room for everyday work.", features: ["500 AI messages per month", "Advanced AI workspace tools", "Research and file assistance", "Priority support when available"], featured: true },
  { name: "Ultra", price: "₹999", detail: "For ambitious, high-volume creators.", features: ["2,000 AI messages per month", "Expanded AI workspace features", "Higher usage allowance", "Early access to eligible features"], featured: false },
];

export default function PricingPage() {
  return (
    <main className="pricing-page">
      <header className="pricing-top"><Link href="/" className="pricing-brand"><span>X</span> XELVYQ AI</Link><Link href="/" className="pricing-back">← Back to workspace</Link></header>
      <section className="pricing-hero">
        <div className="pricing-eyebrow">MEMBERSHIP · XELVYQ AI</div>
        <h1>Choose your next<br/><span>level of possibility.</span></h1>
        <p>Start with the essentials. Upgrade when your ideas need more room.</p>
      </section>
      <section className="pricing-grid" aria-label="Subscription plans">
        {plans.map((plan) => <article className={`pricing-card ${plan.featured ? "pricing-featured" : ""}`} key={plan.name}>
          {plan.featured && <div className="pricing-popular">MOST POPULAR</div>}
          <div className="pricing-plan-name">{plan.name}</div>
          <div className="pricing-price">{plan.price}<span> / month</span></div>
          <p className="pricing-detail">{plan.detail}</p>
          <ul>{plan.features.map((feature) => <li key={feature}><span>✓</span>{feature}</li>)}</ul>
          {plan.name === "Free" ? <Link className="pricing-action" href="/">Continue with Free</Link> : <button className="pricing-action pricing-disabled" type="button" disabled aria-describedby="payment-status">Coming soon</button>}
        </article>)}
      </section>
      <p id="payment-status" className="pricing-notice">Paid subscriptions are not available yet. Secure checkout, account-based membership, and payment confirmation must be connected and tested before customers can be charged. No payment is taken on this page.</p>
      <footer className="pricing-footer">© {new Date().getFullYear()} XELVYQ AI · <Link href="/privacy">Privacy</Link></footer>
    </main>
  );
}
