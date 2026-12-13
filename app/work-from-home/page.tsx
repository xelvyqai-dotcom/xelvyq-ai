import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Work From Home — Coming Soon",
  description: "The XELVYQ AI remote jobs marketplace is coming soon. Verified remote opportunities, clear pay and transparent hiring.",
  alternates: { canonical: "/work-from-home" },
  openGraph: {
    title: "Work From Home | XELVYQ AI — Coming Soon",
    description: "A trusted remote-work marketplace is on its way.",
    url: "https://www.xelvyqai.live/work-from-home",
    siteName: "XELVYQ AI",
    type: "website",
  },
};

const areas = [
  { icon: "✦", title: "Customer support", detail: "Remote customer experience and support roles." },
  { icon: "⌘", title: "Content & social media", detail: "Writing, content production and community roles." },
  { icon: "◇", title: "Design & creative", detail: "Visual design, video and creative project work." },
  { icon: "⌁", title: "Software & AI", detail: "Development, testing and AI-related opportunities." },
  { icon: "⌕", title: "Research & data", detail: "Research, data operations and analytical work." },
  { icon: "↗", title: "Operations", detail: "Project coordination and business operations." },
];

export default function WorkFromHomePage() {
  return (
    <main className="remote-page">
      <header className="remote-topbar">
        <a className="remote-brand" href="/" aria-label="XELVYQ AI home"><span className="remote-brand-mark">X</span><span>XELVYQ <i>AI</i></span></a>
        <nav aria-label="Main navigation">
          <a href="/">AI workspace</a>
          <a href="/pricing">Plans</a>
          <a className="remote-nav-cta" href="#launch">Coming soon <span>↗</span></a>
        </nav>
      </header>

      <section className="remote-hero">
        <div className="remote-hero-copy">
          <div className="remote-eyebrow"><span /> XELVYQ AI · REMOTE WORK</div>
          <h1>Work from anywhere.<br /><em>Get paid for real work.</em></h1>
          <p>We’re building a remote-work marketplace designed to connect people with genuine opportunities, verified employers and transparent payment terms.</p>
          <div className="remote-hero-actions">
            <a className="remote-primary" href="#launch">Launching soon <span>↗</span></a>
            <a className="remote-secondary" href="#areas">Explore work areas</a>
          </div>
          <div className="remote-trust-row"><span>✓ Verified opportunities planned</span><span>✓ Clear pay and role details</span><span>✓ No job application fees</span></div>
        </div>
        <div className="remote-visual" aria-hidden="true">
          <div className="remote-orbit remote-orbit-a" /><div className="remote-orbit remote-orbit-b" />
          <div className="remote-glass-card">
            <div className="remote-card-top"><span className="remote-card-dot" /> XELVYQ WORK <span className="remote-card-live">SOON</span></div>
            <div className="remote-card-symbol">X</div>
            <strong>Real work. Clear pay.</strong>
            <p>A better way to discover remote opportunities.</p>
            <div className="remote-card-tags"><span>Remote</span><span>Verified</span><span>Global</span></div>
          </div>
          <div className="remote-float remote-float-one">🌍 <span>Global opportunities</span></div>
          <div className="remote-float remote-float-two">✦ <span>Fair, clear pay</span></div>
        </div>
      </section>

      <section className="remote-section" id="areas">
        <div className="remote-section-heading">
          <div><div className="remote-eyebrow">POSSIBLE WORK AREAS</div><h2>Explore what’s ahead</h2></div>
          <p>These categories show the types of work the marketplace may support. They are not current vacancies or job offers.</p>
        </div>
        <div className="remote-area-grid">
          {areas.map((area) => <article className="remote-area-card" key={area.title}><span className="remote-area-icon">{area.icon}</span><h3>{area.title}</h3><p>{area.detail}</p><span className="remote-area-arrow">↗</span></article>)}
        </div>
      </section>

      <section className="remote-join-section" id="launch">
        <div className="remote-join-copy">
          <div className="remote-eyebrow">WE’RE GETTING READY</div>
          <h2>Better work.<br /><em>On your terms.</em></h2>
          <p>The marketplace is under development. We’re working towards genuine job listings with employer details, responsibilities, eligibility, pay rates and clear hiring steps.</p>
          <div className="remote-note"><strong>Coming soon — not open yet</strong><span>Job listings, applications and worker payments are not active. No jobs or earnings are being promised at this stage. XELVYQ AI will never ask applicants to pay a fee to access a job.</span></div>
        </div>
        <div className="remote-form">
          <div className="remote-form-heading"><span>THE NEXT CHAPTER</span><h3>Work From Home</h3><p>We’re preparing the experience.</p></div>
          <div className="remote-coming-soon-mark" role="status" aria-live="polite"><span className="remote-coming-soon-dot" /><strong>COMING SOON</strong></div>
          <p className="remote-coming-soon-copy">We’ll open this section when real opportunities and the application process are ready. Please check back soon.</p>
          <a className="remote-submit remote-coming-soon-link" href="/">Explore XELVYQ AI <span>↗</span></a>
          <p className="remote-form-privacy">No applications are being collected on this page right now.</p>
        </div>
      </section>

      <section className="remote-faq">
        <div><span>01</span><div><h3>Are jobs available right now?</h3><p>No. The remote-work marketplace is coming soon. No vacancies are currently advertised through this page.</p></div></div>
        <div><span>02</span><div><h3>Will the jobs be paid?</h3><p>The goal is to list genuine paid roles with pay and payment terms shown clearly. A listing will only be presented as available once it has been verified.</p></div></div>
        <div><span>03</span><div><h3>Do I need to pay to apply?</h3><p>No. Applicants will not be charged a fee by XELVYQ AI to apply for a job.</p></div></div>
      </section>
    </main>
  );
}
