"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bookmark, Clapperboard, Film, Image as ImageIcon, Trash2, FolderOpen, LoaderCircle, Search, Download, Sparkles, Layers3, X, Clock3 } from "lucide-react";
import "../studio/studio.css";

type ProjectKind = "director" | "video" | "image" | "film-edit";
type Project = { id: string; title: string; kind: ProjectKind; content: unknown; created_at: string; updated_at: string };
type Filter = "all" | ProjectKind;

const filters: Array<{ id: Filter; label: string }> = [
  { id: "all", label: "All projects" },
  { id: "director", label: "Director" },
  { id: "video", label: "Videos" },
  { id: "image", label: "Images" },
  { id: "film-edit", label: "Film edits" },
];

const kindLabel: Record<ProjectKind, string> = {
  director: "AI Director",
  video: "Video project",
  image: "Image project",
  "film-edit": "Film edit",
};

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Project | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [deleting, setDeleting] = useState<string | null>(null);

  async function load() {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/projects", { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (response.status === 401) { window.location.assign("/login?next=/projects"); return; }
      if (!response.ok) throw new Error(data.error || "Could not load projects.");
      setProjects(Array.isArray(data.projects) ? data.projects : []);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not load projects.");
    } finally { setBusy(false); }
  }

  useEffect(() => { void load(); }, []);

  const visibleProjects = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return projects.filter(project => {
      const matchesKind = filter === "all" || project.kind === filter;
      const matchesQuery = !needle || project.title.toLowerCase().includes(needle) || kindLabel[project.kind].toLowerCase().includes(needle);
      return matchesKind && matchesQuery;
    }).sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  }, [projects, query, filter]);

  async function remove(id: string) {
    if (!window.confirm("Delete this saved project? This cannot be undone.")) return;
    setDeleting(id); setError("");
    try {
      const response = await fetch("/api/projects?id=" + encodeURIComponent(id), { method: "DELETE" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Could not delete project.");
      setProjects(items => items.filter(item => item.id !== id));
      if (selected?.id === id) setSelected(null);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Could not delete project.");
    } finally { setDeleting(null); }
  }

  function exportProject(project: Project) {
    const blob = new Blob([JSON.stringify(project, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "xelvyq-" + project.kind + "-" + project.id.slice(0, 8) + ".json";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const icon = (kind: ProjectKind) => kind === "video" ? <Film size={18}/> : kind === "image" ? <ImageIcon size={18}/> : kind === "film-edit" ? <Layers3 size={18}/> : <Clapperboard size={18}/>;
  const counts = (kind: Filter) => kind === "all" ? projects.length : projects.filter(project => project.kind === kind).length;

  return <main className="studio-shell" style={{ minHeight: "100vh" }}>
    <aside className="studio-rail">
      <Link href="/" className="studio-brand"><span className="studio-mark">X</span><span>XELVYQ <b>AI</b></span></Link>
      <div className="studio-rail-label">WORKSPACE</div>
      <Link className="studio-nav selected" href="/projects"><FolderOpen size={17}/> My projects</Link>
      <Link className="studio-nav" href="/studio"><Clapperboard size={17}/> Creative Studio</Link>
      <div className="studio-rail-bottom">PRIVATE PROJECT LIBRARY</div>
    </aside>

    <section className="studio-main">
      <header className="studio-topbar">
        <div><Link href="/" className="studio-back"><ArrowLeft size={15}/> Back to chat</Link><span className="studio-breadcrumb"> / My projects</span></div>
        <Link href="/studio" className="studio-download"><Sparkles size={14}/> Create a project ↗</Link>
      </header>

      <div className="studio-content">
        <div className="studio-heading">
          <div className="studio-kicker"><Bookmark size={13}/> YOUR PRIVATE WORKSPACE</div>
          <h1>Your creative <em>library.</em></h1>
          <p>Find and manage the projects you have saved to your XELVYQ AI account.</p>
        </div>

        <div className="studio-workgrid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", marginBottom: 22 }}>
          <article className="studio-form-panel" style={{ minHeight: 100, padding: 16 }}><small className="studio-label">TOTAL PROJECTS</small><strong style={{ display: "block", fontSize: 28, color: "#f5f0ff" }}>{projects.length}</strong></article>
          <article className="studio-form-panel" style={{ minHeight: 100, padding: 16 }}><small className="studio-label">DIRECTOR PLANS</small><strong style={{ display: "block", fontSize: 28, color: "#f5f0ff" }}>{counts("director")}</strong></article>
          <article className="studio-form-panel" style={{ minHeight: 100, padding: 16 }}><small className="studio-label">GENERATED MEDIA</small><strong style={{ display: "block", fontSize: 28, color: "#f5f0ff" }}>{counts("video") + counts("image")}</strong></article>
        </div>

        <section className="studio-form-panel" style={{ marginBottom: 18 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ position: "relative", flex: "1 1 240px" }}>
              <Search size={15} style={{ position: "absolute", left: 12, top: 14, color: "#8f879e" }}/>
              <input className="studio-input" aria-label="Search projects" placeholder="Search your projects…" value={query} onChange={event => setQuery(event.target.value)} style={{ paddingLeft: 36, margin: 0 }}/>
            </div>
            <span style={{ color: "#9e96ad", fontSize: 11 }}>{visibleProjects.length} shown</span>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
            {filters.map(item => <button key={item.id} type="button" className="studio-download" aria-pressed={filter === item.id} onClick={() => setFilter(item.id)} style={{ borderColor: filter === item.id ? "#8d6be9" : undefined, background: filter === item.id ? "rgba(141,107,233,.16)" : undefined }}>{item.label} · {counts(item.id)}</button>)}
          </div>
        </section>

        {error && <p className="studio-error" role="alert">{error}</p>}
        {busy ? <div className="studio-empty"><LoaderCircle className="studio-spin" size={24}/><p>Loading your library…</p></div>
        : visibleProjects.length === 0 ? <div className="studio-empty" style={{ minHeight: 300 }}>
          <FolderOpen size={36}/>
          <b>{projects.length === 0 ? "Your workspace is ready." : "No matching projects."}</b>
          <p>{projects.length === 0 ? "Save a Director plan, generated image, video or film-edit settings and it will appear here." : "Try another search or project type."}</p>
          {projects.length === 0 ? <Link href="/studio" className="studio-download">Open Creative Studio ↗</Link> : <button className="studio-download" onClick={() => { setQuery(""); setFilter("all"); }}>Clear filters</button>}
        </div> : <div className="studio-workgrid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(250px,1fr))" }}>
          {visibleProjects.map(project => <article key={project.id} className="studio-form-panel" style={{ minHeight: 185 }}>
            <div className="studio-panel-title"><span>{icon(project.kind)}</span><div style={{ minWidth: 0 }}><b style={{ overflowWrap: "anywhere" }}>{project.title}</b><small>{kindLabel[project.kind]} · {new Date(project.updated_at).toLocaleDateString()}</small></div></div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#948ba4", fontSize: 11, marginTop: 18 }}><Clock3 size={12}/> Updated {new Date(project.updated_at).toLocaleString()}</div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 18 }}>
              <button className="studio-download" onClick={() => setSelected(project)}>View details</button>
              {project.kind === "director" && <Link className="studio-download" href={"/studio?restore=" + encodeURIComponent(project.id)}>Continue in Director ↗</Link>}
              <button className="studio-download" onClick={() => exportProject(project)} aria-label={"Export " + project.title}><Download size={13}/> Export</button>
              <button className="studio-download" onClick={() => void remove(project.id)} disabled={deleting === project.id} aria-label={"Delete " + project.title}>{deleting === project.id ? <LoaderCircle className="studio-spin" size={13}/> : <Trash2 size={13}/>} Delete</button>
            </div>
          </article>)}
        </div>}

        {selected && <section className="studio-output-panel" style={{ marginTop: 20, minHeight: 220 }}>
          <div className="studio-output-head">
            <div><span className="studio-output-icon">{icon(selected.kind)}</span><div><b>{selected.title}</b><small>{kindLabel[selected.kind]} · Saved project data</small></div></div>
            <button className="studio-download" onClick={() => setSelected(null)}><X size={14}/> Close</button>
          </div>
          <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", padding: 20, color: "#d8d5e1", fontSize: 12, lineHeight: 1.7, maxHeight: 520, overflow: "auto" }}>{JSON.stringify(selected.content, null, 2)}</pre>
          <div style={{ padding: "0 20px 18px" }}><button className="studio-download" onClick={() => exportProject(selected)}><Download size={14}/> Export this project</button></div>
          {selected.kind === "film-edit" && <p className="studio-free-note" style={{ padding: "0 20px 16px" }}>Film-edit saves contain edit settings. Original video and audio files stay on the device where they were uploaded.</p>}
        </section>}
      </div>
    </section>
  </main>;
}
