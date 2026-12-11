import { ArrowUpRight, Compass, ShieldCheck, Sparkles } from "lucide-react";

const principles = [
  {
    icon: Compass,
    title: "Useful intelligence",
    copy: "Help people think clearly, explore difficult questions, create, and turn ideas into practical next steps.",
  },
  {
    icon: ShieldCheck,
    title: "Trust by design",
    copy: "Build with privacy, security, transparency, and responsible product decisions at the centre.",
  },
  {
    icon: Sparkles,
    title: "Progress for everyone",
    copy: "Make capable AI experiences approachable for individuals, teams, businesses, and developers worldwide.",
  },
];

const roadmap = [
  ["NOW", "Make the core experience dependable", "Improve answer quality, conversation continuity, speed, and recovery when services fail."],
  ["NEXT", "Expand the platform", "Develop useful tools, workflows, and integrations around the AI workspace."],
  ["LONG TERM", "Build for the global ecosystem", "Create products and infrastructure that people and organisations can build their work around."],
];

export default function MissionSection() {
  return (
    <section className="mission-section" aria-labelledby="mission-title">
      <div className="mission-heading">
        <span className="mission-kicker">THE XELVYQ AI MISSION</span>
        <h2 id="mission-title">Build AI that moves the world <span>forward.</span></h2>
        <p>Our ambition is to make powerful, useful AI more accessible—and earn trust by solving real problems, one experience at a time.</p>
      </div>

      <div className="mission-principles">
        {principles.map(({ icon: Icon, title, copy }) => (
          <article className="mission-principle" key={title}>
            <span className="mission-icon"><Icon size={18} /></span>
            <h3>{title}</h3>
            <p>{copy}</p>
          </article>
        ))}
      </div>

      <div className="mission-roadmap">
        <div className="mission-roadmap-heading">
          <span className="mission-kicker">OUR DIRECTION</span>
          <span className="mission-roadmap-note">A long-term commitment, built in stages</span>
        </div>
        <div className="mission-roadmap-grid">
          {roadmap.map(([phase, title, copy]) => (
            <article className="mission-stage" key={phase}>
              <span>{phase}</span>
              <h3>{title}</h3>
              <p>{copy}</p>
            </article>
          ))}
        </div>
      </div>

      <a className="mission-founder-link" href="/founder">
        Meet the founder and learn about the company <ArrowUpRight size={14} />
      </a>
    </section>
  );
}
