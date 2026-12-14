import Link from "next/link";
import { ArrowLeft, ArrowUpRight, BrainCircuit, Clapperboard, ImagePlus, Film, Scissors, FolderOpen, Sparkles, ShieldCheck, Workflow } from "lucide-react";
import "./pipeline.css";

const stages = [
  { number: "01", title: "Shape the idea", label: "CONCEPT & STORY", detail: "Turn a rough brief into a story direction, script, storyboard, shot list and continuity guide.", href: "/studio?tab=director2", action: "Open AI Director", icon: BrainCircuit },
  { number: "02", title: "Build the visual world", label: "LOOK & REFERENCES", detail: "Create visual references and define the look that will carry through your production.", href: "/studio?tab=image", action: "Open Image Studio", icon: ImagePlus },
  { number: "03", title: "Create the scenes", label: "VIDEO PRODUCTION", detail: "Take a shot prompt into video generation. Review job status and the resulting clip in Video Studio.", href: "/studio?tab=video", action: "Open Video Studio", icon: Film },
  { number: "04", title: "Assemble the film", label: "EDIT & FINISH", detail: "Bring your media into the editing workspace, refine the sequence and prepare your export.", href: "/studio?tab=filmEditor", action: "Open Film Editor", icon: Scissors },
  { number: "05", title: "Keep your work", label: "SAVE & CONTINUE", detail: "Return to your saved production plans and project records whenever you need them.", href: "/projects", action: "Open My Projects", icon: FolderOpen },
];

export default function CreationPipelinePage() {
  return <main className="pipeline-page">
    <header className="pipeline-nav">
      <Link href="/" className="pipeline-brand"><span className="pipeline-mark">X</span> XELVYQ <i>AI</i></Link>
      <div className="pipeline-nav-actions"><Link href="/universe">Universe</Link><Link href="/studio" className="pipeline-back"><ArrowLeft size={15}/> Creative Studio</Link></div>
    </header>
    <section className="pipeline-hero">
      <div className="pipeline-orb" aria-hidden="true"><div/><div/><div/></div>
      <div className="pipeline-kicker"><span/> XELVYQ CREATION SYSTEM / 03.0</div>
      <h1>One idea.<br/><em>One connected pipeline.</em></h1>
      <p>Move from your first concept to a finished creative in one guided workspace. Each stage opens the XELVYQ tool built for that part of the process.</p>
      <div className="pipeline-hero-actions"><Link href="/studio?tab=director2" className="pipeline-primary">Start with AI Director <ArrowUpRight size={16}/></Link><Link href="/projects" className="pipeline-secondary">View saved projects</Link></div>
      <div className="pipeline-assurance"><ShieldCheck size={14}/> Your existing tools, accounts and generation controls stay in place.</div>
    </section>
    <section className="pipeline-flow">
      <div className="pipeline-section-head"><div><span>THE WORKFLOW / 05 STAGES</span><h2>From brief to <em>final cut.</em></h2></div><p>Choose a stage to continue. Your tools remain independently accessible in Creative Studio.</p></div>
      <div className="pipeline-stages">
        {stages.map((stage, index) => { const Icon = stage.icon; return <article className="pipeline-stage" key={stage.number}>
          <div className="pipeline-stage-index"><span>{stage.number}</span>{index < stages.length - 1 && <i/>}</div>
          <div className="pipeline-stage-card">
            <div className="pipeline-stage-top"><span>{stage.label}</span><Icon size={19}/></div>
            <h3>{stage.title}</h3><p>{stage.detail}</p>
            <Link href={stage.href} className="pipeline-stage-link">{stage.action} <ArrowUpRight size={14}/></Link>
          </div>
        </article>; })}
      </div>
    </section>
    <section className="pipeline-footer">
      <div className="pipeline-footer-icon"><Workflow size={21}/></div>
      <div><span>CONNECTED BY DESIGN</span><h2>Keep your creative momentum.</h2><p>Use the tools together, save your work where supported, and return to the next stage when you’re ready.</p></div>
      <Link href="/studio" className="pipeline-footer-link">Explore all tools <ArrowUpRight size={15}/></Link>
    </section>
    <footer className="pipeline-bottom"><Sparkles size={13}/> XELVYQ AI · THINK BEYOND. BUILD WHAT'S NEXT.</footer>
  </main>;
}
