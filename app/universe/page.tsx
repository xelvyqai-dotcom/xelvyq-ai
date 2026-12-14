"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowUpRight, BookmarkPlus, Check, Clapperboard, Copy, Flame, Image, Layers3, Play, Share2, Sparkles, WandSparkles, Zap } from "lucide-react";
import "./universe.css";

const starters = [
  { id: "neo-city", tag: "CINEMATIC WORLD", title: "A city that wakes beneath the ocean", description: "Build an atmospheric sci-fi world with glowing architecture, deep-sea light and a mysterious first reveal.", prompt: "Create a cinematic sci-fi short about a futuristic city waking beneath the ocean. Establish the world, reveal a mysterious signal, and end with a striking visual twist. Use atmospheric lighting, detailed environments and a coherent visual style.", kind: "Film concept", icon: Clapperboard },
  { id: "dreamwear", tag: "VISUAL EXPERIMENT", title: "Fashion from a future civilization", description: "Explore a distinctive editorial direction with sculptural silhouettes and impossible materials.", prompt: "Develop a high-concept fashion editorial from a future civilization. Create a coherent art direction, three visual scenes, dramatic lighting and original material details. Avoid existing brand logos.", kind: "Image direction", icon: Image },
  { id: "tiny-world", tag: "STORY CHALLENGE", title: "A tiny world inside an ordinary object", description: "Turn an everyday object into the doorway to an unexpected miniature universe.", prompt: "Create a magical short-film concept where an ordinary object contains a hidden miniature universe. Include a strong opening hook, three connected scenes and a memorable ending.", kind: "Story concept", icon: Layers3 },
];

const challenges = [
  { number: "01", title: "One prompt. Three worlds.", detail: "Take one idea and interpret it in three completely different visual styles.", time: "THIS WEEK" },
  { number: "02", title: "The impossible reveal", detail: "Create a short visual story with a reveal that changes how the opening is understood.", time: "COMMUNITY PROMPT" },
];

export default function UniversePage() {
  const [copied, setCopied] = useState("");
  const [shared, setShared] = useState(false);

  async function copyPrompt(id: string, prompt: string) {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(id);
      window.setTimeout(() => setCopied(""), 1800);
    } catch {
      setCopied("");
    }
  }

  async function shareUniverse() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: "XELVYQ UNIVERSE", text: "Explore creative ideas and challenges on XELVYQ AI.", url });
      else { await navigator.clipboard.writeText(url); setShared(true); window.setTimeout(() => setShared(false), 1800); }
    } catch { /* Share sheet dismissed. */ }
  }

  return <main className="universe-page">
    <header className="universe-nav">
      <Link href="/" className="universe-brand"><span className="universe-mark">X</span><span>XELVYQ <i>AI</i></span></Link>
      <nav><Link href="/creation-pipeline">Creation Pipeline</Link><Link href="/studio">Creative Studio</Link><Link href="/projects">My Projects</Link></nav>
      <button className="universe-share" onClick={shareUniverse}><Share2 size={15}/>{shared ? "Link copied" : "Share Universe"}</button>
    </header>

    <section className="universe-hero">
      <div className="universe-hero-art" aria-hidden="true"><div className="universe-ring ring-one"/><div className="universe-ring ring-two"/><div className="universe-ring ring-three"/><div className="universe-sigil">X</div><span className="universe-star star-a">✦</span><span className="universe-star star-b">✧</span></div>
      <div className="universe-kicker"><span/> XELVYQ CREATIVE NETWORK / 01</div>
      <h1>Ideas don’t end.<br/><em>They evolve.</em></h1>
      <p>Step into a space for creative experiments. Start with an idea, shape it in XELVYQ AI, then share what you make with the world.</p>
      <div className="universe-actions"><Link href="/studio?tab=director2" className="universe-primary"><WandSparkles size={16}/> Create something <ArrowUpRight size={16}/></Link><a href="#discover" className="universe-secondary">Explore starter ideas <ArrowUpRight size={14}/></a></div>
      <div className="universe-stats"><span><Sparkles size={13}/> YOUR NEXT BIG IDEA STARTS HERE</span><span><Zap size={13}/> CREATE · EXPERIMENT · SHARE</span></div>
    </section>

    <section className="universe-section" id="discover">
      <div className="universe-section-head"><div><span className="universe-label">01 / DISCOVER</span><h2>Start with a spark.</h2><p>Use a starter idea as-is or make it your own. These are launch prompts, not community submissions.</p></div><span className="universe-section-mark"><Flame size={17}/> CREATIVE STARTERS</span></div>
      <div className="universe-starter-grid">
        {starters.map((item) => { const Icon = item.icon; return <article className="universe-card" key={item.id}>
          <div className={"universe-card-art art-" + item.id}><div className="card-art-orbit"/><Icon size={30}/><span>{item.tag}</span></div>
          <div className="universe-card-copy"><span className="universe-card-kind">{item.kind}</span><h3>{item.title}</h3><p>{item.description}</p>
            <div className="universe-card-actions"><button onClick={() => copyPrompt(item.id, item.prompt)}>{copied === item.id ? <Check size={14}/> : <Copy size={14}/>} {copied === item.id ? "Copied" : "Copy prompt"}</button><Link href="/studio?tab=director2"><Play size={13}/> Open Director <ArrowUpRight size={13}/></Link></div>
          </div>
        </article>; })}
      </div>
    </section>

    <section className="universe-challenges">
      <div className="universe-section-head"><div><span className="universe-label">02 / TAKE THE CHALLENGE</span><h2>Make it your world.</h2><p>Creative exercises to stretch one idea in unexpected directions.</p></div><span className="universe-section-mark"><Flame size={17}/> OPEN CHALLENGES</span></div>
      <div className="universe-challenge-grid">{challenges.map(challenge => <article className="universe-challenge" key={challenge.number}><span>{challenge.number} / XU</span><small>{challenge.time}</small><h3>{challenge.title}</h3><p>{challenge.detail}</p><Link href="/studio?tab=director2">Take this prompt <ArrowUpRight size={14}/></Link></article>)}</div>
    </section>

    <section className="universe-next">
      <div className="universe-next-icon"><BookmarkPlus size={21}/></div><div><span className="universe-label">03 / MAKE SOMETHING WORTH SHARING</span><h2>Your next creation starts here.</h2><p>Build with AI Director, create scenes in Video Studio and keep your work in My Projects.</p></div><Link href="/creation-pipeline">Open Creation Pipeline <ArrowUpRight size={15}/></Link>
    </section>
    <footer className="universe-footer"><span>✦ XELVYQ AI / UNIVERSE</span><span>THINK BEYOND. BUILD WHAT’S NEXT.</span><Link href="/">Back to XELVYQ AI</Link></footer>
  </main>;
}
