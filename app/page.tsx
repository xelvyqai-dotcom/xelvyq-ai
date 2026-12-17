import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Atom, AudioWaveform, BrainCircuit, Layers3, Sparkles, Workflow, Zap } from "lucide-react";

export const metadata: Metadata = {
  title: "XELVYQ AI | AI Chat, Creative Studio & Video Tools",
  description: "Explore ideas, research, write, create images and videos, and edit films in one connected AI workspace. Start with XELVYQ AI.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "XELVYQ AI | AI Chat, Creative Studio & Video Tools",
    description: "Explore ideas, research, write, create images and videos, and edit films in one connected AI workspace.",
    url: "https://www.xelvyqai.live/",
    type: "website",
  },
};

const features = [
  { number: "01", icon: BrainCircuit, title: "Think with intelligence", copy: "Shape an idea into a concept, script, storyboard and production-ready shot plan with AI Director." },
  { number: "02", icon: Layers3, title: "Create without friction", copy: "Create images and videos, then bring your scenes together in a complete creative studio." },
  { number: "03", icon: Workflow, title: "Turn plans into progress", copy: "Edit, refine and assemble your work into a finished film — all inside one connected AI workspace." },
];

export default function Home() {
  return (
    <main className="future-home">
      <header className="future-nav">
        <Link href="/" className="future-brand"><span className="future-brand-mark">X</span><span>XELVYQ <i>AI</i></span></Link>
        <nav className="future-nav-links" aria-label="Main navigation">
          <a href="#platform">Platform</a><a href="#capabilities">Capabilities</a><Link href="/nexus">NEXUS</Link><Link href="/creation-pipeline">Creation Pipeline</Link><Link href="/workbench">Workspace</Link><Link href="/universe">Universe</Link><Link href="/pricing">Plans</Link>
        </nav>
        <div className="future-nav-actions"><Link className="future-signin" href="/login">Sign in</Link><Link className="future-launch" href="/workspace">Launch AI <ArrowUpRight size={15}/></Link></div>
      </header>

      <section className="future-hero">
        <div className="future-grid-glow" aria-hidden="true"/>
        <div className="future-hero-copy">
          <div className="future-eyebrow"><span className="future-live-dot"/> AN INTELLIGENT SPACE FOR WHAT'S NEXT</div>
          <h1>Think beyond.<br/><span>Build what’s next.</span></h1>
          <p className="future-lede">More than another AI chatbot. Chat, create images, make videos, edit films and turn your ideas into something real — all in one connected AI platform.</p>
          <div className="future-hero-actions"><Link className="future-primary" href="/workspace">Enter XELVYQ AI <ArrowUpRight size={17}/></Link><a className="future-secondary" href="#platform">Discover the platform <ArrowDown size={15}/></a></div>
          <div className="future-proof"><span><i/> AI workspace</span><span><i/> Creative tools</span><span><i/> Connected workflows</span></div>
        </div>
        <div className="future-visual" aria-label="Abstract animated XELVYQ AI intelligence core">
          <div className="future-orbit orbit-a"/><div className="future-orbit orbit-b"/><div className="future-orbit orbit-c"/>
          <div className="future-orbit-node node-a"/><div className="future-orbit-node node-b"/><div className="future-orbit-node node-c"/>
          <div className="future-core-halo"/><div className="future-core"><span>X</span><small>INTELLIGENCE CORE</small></div>
          <div className="future-float-card float-top"><Sparkles size={14}/><span>Ideas, amplified</span></div>
          <div className="future-float-card float-bottom"><AudioWaveform size={15}/><span>One connected workspace</span></div>
          <div className="future-visual-caption">XELVYQ / SYSTEM 01</div>
        </div>
        <a className="future-scroll" href="#platform"><span>SCROLL TO EXPLORE</span><div><ArrowDown size={14}/></div></a>
      </section>

      <section className="future-intro future-reveal" id="platform">
        <div className="future-section-label"><span>01 / THE PLATFORM</span><span>INTELLIGENCE, IN MOTION</span></div>
        <div className="future-intro-grid"><h2>Not just answers.<br/><em>A better way forward.</em></h2><p>XELVYQ AI is being built as one connected creative platform: bring an idea, shape it with AI Director, create images and videos, edit your film and bring the finished vision to life — without jumping between five different apps.</p></div>
        <div className="future-statement-line"><span>THINK</span><b>·</b><span>CREATE</span><b>·</b><span>BUILD</span><b>·</b><span>EVOLVE</span></div>
      </section>

      <section className="future-capabilities" id="capabilities">
        <div className="future-section-label"><span>02 / CAPABILITIES</span><span>BUILT FOR MOMENTUM</span></div>
        <div className="future-cap-heading"><h2>One space.<br/><em>More possibilities.</em></h2><p>From your first idea to the final film, the tools work together in one place.</p></div>
        <div className="future-feature-grid">{features.map((feature) => { const Icon = feature.icon; return <article className="future-feature-card future-reveal" key={feature.number}><div className="future-feature-top"><span>{feature.number} / 03</span><Icon size={22}/></div><h3>{feature.title}</h3><p>{feature.copy}</p><span className="future-feature-line"/></article>; })}</div>
      </section>

      <section className="future-deep future-reveal">
        <div className="future-deep-art"><div className="deep-ring deep-ring-one"/><div className="deep-ring deep-ring-two"/><div className="deep-ring deep-ring-three"/><div className="deep-chip"><Atom size={31}/><span>EXPLORE THE UNKNOWN</span></div></div>
        <div className="future-deep-copy"><div className="future-section-label"><span>03 / YOUR NEXT MOVE</span></div><h2>Big ideas deserve<br/><em>space to grow.</em></h2><p>Chat, create images, make videos and edit films. XELVYQ AI is designed to help turn your imagination into something real.</p><Link className="future-primary" href="/workspace">Start exploring <ArrowRight size={17}/></Link></div>
      </section>

      <section className="future-final future-reveal">
        <div className="future-final-kicker"><Zap size={14}/> THE FUTURE IS A WORK IN PROGRESS</div>
        <h2>Ready when<br/><em>you are.</em></h2>
        <p>One AI platform for chat, image creation, video generation and film editing. Think beyond. Build what’s next.</p>
        <Link className="future-primary" href="/nexus">Explore NEXUS <ArrowUpRight size={17}/></Link>
        <div className="future-final-orb" aria-hidden="true"><div/><div/><div/></div>
      </section>
    </main>
  );
}
