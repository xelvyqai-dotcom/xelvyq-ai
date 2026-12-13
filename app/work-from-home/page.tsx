import type { Metadata } from "next";
import WorkFromHomeForm from "../../components/work-from-home-form";

export const metadata: Metadata = {
  title: "Work From Home Opportunities",
  description: "Explore remote-work interest areas and join the XELVYQ AI talent network. Submit your profile for future opportunities.",
  alternates: { canonical: "/work-from-home" },
  openGraph: {
    title: "Work From Home | XELVYQ AI",
    description: "Join the XELVYQ AI remote talent network.",
    url: "https://xelvyqai.live/work-from-home",
    siteName: "XELVYQ AI",
    type: "website",
  },
};

const areas = [
  { icon: "✦", title: "Customer support", detail: "Help people, answer questions and improve customer experiences." },
  { icon: "⌘", title: "Content & social media", detail: "Create useful content, write copy and support online communities." },
  { icon: "◇", title: "Design & creative", detail: "Contribute visual design, video, brand and creative work." },
  { icon: "⌁", title: "Software & AI", detail: "Explore web development, quality testing and AI-related projects." },
  { icon: "⌕", title: "Research & data", detail: "Support research, data organisation and clear reporting." },
  { icon: "↗", title: "Operations", detail: "Help coordinate projects, documentation and day-to-day workflows." },
];

export default function WorkFromHomePage() {
  return (
    <main className="remote-page">
      <header className="remote-topbar">
        <a className="remote-brand" href="/" aria-label="XELVYQ AI home"><span className="remote-brand-mark">X</span><span>XELVYQ <i>AI</i></span></a>
        <nav aria-label="Main navigation">
          <a href="/">AI workspace</a>
          <a href="/pricing">Plans</a>
          <a className="remote-nav-cta" href="#join">Join the talent network <span>↗</span></a>
        </nav>
      </header>

      <section className="remote-hero">
        <div className="remote-hero-copy">
          <div className="remote-eyebrow"><span /> REMOTE WORK · GLOBAL TALENT</div>
          <h1>Work from anywhere.<br /><em>Build what’s next.</em></h1>
          <p>Discover remote-work pathways and register your interest in future opportunities with the XELVYQ AI network.</p>
          <div className="remote-hero-actions">
            <a className="remote-primary" href="#join">Join the talent network <span>↗</span></a>
            <a className="remote-secondary" href="#areas">Explore work areas</a>
          </div>
          <div className="remote-trust-row"><span>✓ No application fee</span><span>✓ Remote-first interest form</span><span>✓ Open to global applicants</span></div>
        </div>
        <div className="remote-visual" aria-hidden="true">
          <div className="remote-orbit remote-orbit-a" /><div className="remote-orbit remote-orbit-b" />
          <div className="remote-glass-card">
            <div className="remote-card-top"><span className="remote-card-dot" /> XELVYQ TALENT NETWORK <span className="remote-card-live">OPEN</span></div>
            <div className="remote-card-symbol">X</div>
            <strong>Skills have no borders.</strong>
            <p>Connect your skills with future remote projects.</p>
            <div className="remote-card-tags"><span>Flexible</span><span>Remote</span><span>Global</span></div>
          </div>
          <div className="remote-float remote-float-one">🌍 <span>Work globally</span></div>
          <div className="remote-float remote-float-two">✦ <span>Grow your skills</span></div>
        </div>
      </section>

      <section className="remote-section" id="areas">
        <div className="remote-section-heading">
          <div><div className="remote-eyebrow">FIND YOUR PATH</div><h2>Explore remote work areas</h2></div>
          <p>Tell us where your strengths are. These are areas of interest, not advertised vacancies or guaranteed placements.</p>
        </div>
        <div className="remote-area-grid">
          {areas.map((area) => <article className="remote-area-card" key={area.title}><span className="remote-area-icon">{area.icon}</span><h3>{area.title}</h3><p>{area.detail}</p><span className="remote-area-arrow">↗</span></article>)}
        </div>
      </section>

      <section className="remote-join-section" id="join">
        <div className="remote-join-copy">
          <div className="remote-eyebrow">YOUR NEXT STEP</div>
          <h2>Put your skills<br /><em>in motion.</em></h2>
          <p>Share a few details and join our remote talent interest list. If a suitable opportunity becomes available, the team may contact you using the email you provide.</p>
          <div className="remote-note"><strong>Important to know</strong><span>This is an expression-of-interest form, not a job offer. Current vacancies, pay, working hours and selection criteria will be published separately when confirmed. XELVYQ AI does not charge applicants to apply.</span></div>
        </div>
        <WorkFromHomeForm />
      </section>

      <section className="remote-faq">
        <div><span>01</span><div><h3>Can I apply from another country?</h3><p>Yes. The interest form is open to people worldwide. Any future role may have its own location, time-zone or legal eligibility requirements.</p></div></div>
        <div><span>02</span><div><h3>Are jobs available right now?</h3><p>This page is currently collecting expressions of interest. It does not claim that a specific vacancy is open today.</p></div></div>
        <div><span>03</span><div><h3>Do I need to pay to apply?</h3><p>No. Never pay anyone claiming they can guarantee you a job or secure selection with XELVYQ AI.</p></div></div>
      </section>

      <footer className="remote-footer"><a className="remote-brand" href="/"><span className="remote-brand-mark">X</span><span>XELVYQ <i>AI</i></span></a><span>© {new Date().getFullYear()} XELVYQ AI · <a href="/privacy">Privacy</a></span></footer>
    </main>
  );
}
