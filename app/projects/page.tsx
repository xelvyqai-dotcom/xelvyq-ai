"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bookmark, Clapperboard, Film, Image as ImageIcon, Trash2, FolderOpen, LoaderCircle } from "lucide-react";
import "../studio/studio.css";

type Project = { id: string; title: string; kind: "director" | "video" | "image"; content: unknown; created_at: string; updated_at: string };

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Project | null>(null);

  async function load() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/projects", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) { window.location.assign("/login?next=/projects"); return; }
      if (!response.ok) throw new Error(data.error || "Could not load projects.");
      setProjects(Array.isArray(data.projects) ? data.projects : []);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Could not load projects."); }
    finally { setBusy(false); }
  }
  useEffect(() => { void load(); }, []);

  async function remove(id: string) {
    if (!window.confirm("Delete this saved project? This cannot be undone.")) return;
    const response = await fetch("/api/projects?id=" + encodeURIComponent(id), { method: "DELETE" });
    if (!response.ok) { const data = await response.json().catch(() => ({})); setError(data.error || "Could not delete project."); return; }
    setProjects(items => items.filter(item => item.id !== id));
    if (selected?.id === id) setSelected(null);
  }

  const icon = (kind: string) => kind === "video" ? <Film size={18}/> : kind === "image" ? <ImageIcon size={18}/> : <Clapperboard size={18}/>;
  return <main className="studio-shell" style={{ minHeight: "100vh" }}>
    <aside className="studio-rail">
      <Link href="/" className="studio-brand"><span className="studio-mark">X</span><span>XELVYQ <b>AI</b></span></Link>
      <div className="studio-rail-label">WORKSPACE</div>
      <Link className="studio-nav selected" href="/projects"><FolderOpen size={17}/> Projects</Link>
      <Link className="studio-nav" href="/studio"><Clapperboard size={17}/> Creative Studio</Link>
      <div className="studio-rail-bottom">PRIVATE CLOUD LIBRARY</div>
    </aside>
    <section className="studio-main">
      <header className="studio-topbar"><div><Link href="/" className="studio-back"><ArrowLeft size={15}/> Back to chat</Link><span className="studio-breadcrumb"> / Projects</span></div><Link href="/studio" className="studio-download">New project ↗</Link></header>
      <div className="studio-content">
        <div className="studio-heading"><div className="studio-kicker"><Bookmark size={13}/> YOUR WORKSPACE</div><h1>Your <em>projects.</em></h1><p>Creative work saved to your XELVYQ AI account, available when you sign in again.</p></div>
        {error && <p className="studio-error" role="alert">{error}</p>}
        {busy ? <div className="studio-empty"><LoaderCircle className="studio-spin" size={24}/><p>Loading your library…</p></div> : projects.length === 0 ? <div className="studio-empty" style={{ minHeight: 350 }}><FolderOpen size={36}/><b>Your library is ready for its first project.</b><p>Create a Director production pack or video, then use Save project to keep it here.</p><Link href="/studio" className="studio-download">Open Creative Studio ↗</Link></div> : <div className="studio-workgrid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))" }}>{projects.map(project=><article key={project.id} className="studio-form-panel" style={{ minHeight: 180 }}><div className="studio-panel-title"><span>{icon(project.kind)}</span><div><b>{project.title}</b><small>{project.kind.toUpperCase()} · {new Date(project.updated_at).toLocaleDateString()}</small></div></div><div style={{ display:"flex",gap:8,marginTop:22 }}><button className="studio-download" onClick={()=>setSelected(project)}>Open</button><button className="studio-download" onClick={()=>void remove(project.id)} aria-label={"Delete "+project.title}><Trash2 size={14}/> Delete</button></div></article>)}</div>}
        {selected && <section className="studio-output-panel" style={{ marginTop: 18, minHeight: 220 }}><div className="studio-output-head"><div><span className="studio-output-icon">{icon(selected.kind)}</span><div><b>{selected.title}</b><small>Saved project content</small></div></div><button className="studio-download" onClick={()=>setSelected(null)}>Close</button></div><pre style={{ whiteSpace:"pre-wrap", overflowWrap:"anywhere", padding:20, color:"#d8d5e1", fontSize:12, lineHeight:1.7 }}>{JSON.stringify(selected.content,null,2)}</pre></section>}
      </div>
    </section>
  </main>;
}
