"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, BrainCircuit, Search, Sparkles, Trash2 } from "lucide-react";
import { createClient } from "../../../../lib/supabase/client";

type ResearchSource = { title: string; uri: string };
type Brief = { id: string; title: string; question: string; report: string; createdAt: string; sources?: ResearchSource[]; };
async function research(question: string): Promise<{ report: string; sources: ResearchSource[] }> {
  const requestedAt = new Date().toISOString();
  const body = new FormData();
  body.append("messages", JSON.stringify([{ role: "user", content:
    "Act as XELVYQ AI's live strategic market-intelligence analyst. Perform fresh web research now; do not rely on model memory or old reports as evidence of current conditions. Research requested at " + requestedAt + " (UTC). Prioritise primary sources, official company announcements, regulatory filings, current pricing/product pages, reputable current reporting and current market datasets. For every material market or competitor claim, state the source publication/update date separately from the access date. Label figures LIVE/RECENT, DELAYED, HISTORICAL, ESTIMATE or UNVERIFIED as appropriate. Never describe a historical report or undated page as real-time. If no reliable current source can be retrieved, say 'current data not verified' and do not fill gaps from memory. Never invent sources, market sizes, competitor figures, customer evidence, prices or dates. Include direct source URLs in a Sources section, explain data freshness limitations, and end with practical options and validation steps. If web research fails or returns no usable sources, prominently state that live research could not be verified and provide a research plan instead of a supposedly current report.\n\nResearch question: " + question
  }]));
  body.append("research", "true");
  body.append("responseStyle", "Detailed");
  body.append("language", "English");
  const response = await fetch("/api/chat", { method: "POST", body });
  if (!response.ok) { const data = await response.json().catch(() => ({})); throw new Error(data.error || "Research could not be completed."); }
  if (!response.body) throw new Error("Streaming is unavailable in this browser.");
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let buffer = "", output = "";
  const sourceMap = new Map<string, ResearchSource>();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n");
    const events = buffer.split("\n\n"); buffer = events.pop() || "";
    for (const event of events) {
      const line = event.split("\n").find((x) => x.startsWith("data:"));
      if (!line) continue;
      const raw = line.slice(5).trim();
      if (!raw || raw === "[DONE]") continue;
      try {
        const chunk = JSON.parse(raw);
        output += chunk?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text || "").join("") || "";
        const grounding = chunk?.candidates?.[0]?.groundingMetadata?.groundingChunks;
        if (Array.isArray(grounding)) for (const item of grounding) {
          const uri = item?.web?.uri;
          if (typeof uri === "string" && uri.startsWith("https://")) sourceMap.set(uri, { uri, title: typeof item.web.title === "string" ? item.web.title : uri });
        }
      } catch {}
    }
  }
  return { report: output.trim(), sources: [...sourceMap.values()] };
}

export default function StrategicIntelligenceWorkspace() {
  const [question, setQuestion] = useState("");
  const [briefs, setBriefs] = useState<Brief[]>([]);
  const [activeId, setActiveId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [storageStatus, setStorageStatus] = useState<"checking" | "cloud" | "local">("checking");
  const supabase = createClient();
  useEffect(() => {
    let cancelled = false;
    async function load() {
      let localBriefs: Brief[] = [];
      try { const raw = localStorage.getItem("xelvyq-founder-intelligence-v1"); if (raw) { const saved = JSON.parse(raw); if (Array.isArray(saved.briefs)) localBriefs = saved.briefs.filter((b: Brief) => b && typeof b.id === "string" && typeof b.report === "string"); } } catch {}
      if (!cancelled) { setBriefs(localBriefs); setActiveId(localBriefs[0]?.id || ""); setReady(true); }
      try {
        const { data, error } = await supabase.from("founder_workspace_records").select("record_id,payload").eq("module", "strategic-intelligence");
        if (error) throw error;
        const cloudBriefs = (data || []).map((row: { payload: Brief }) => row.payload).filter((b: Brief) => b && typeof b.id === "string");
        const merged = [...cloudBriefs];
        for (const item of localBriefs) if (!merged.some((b) => b.id === item.id)) merged.push(item);
        merged.sort((a,b) => b.createdAt.localeCompare(a.createdAt));
        if (!cancelled) { setBriefs(merged); setActiveId((current) => current || merged[0]?.id || ""); setStorageStatus("cloud"); }
        for (const item of localBriefs) if (!cloudBriefs.some((b) => b.id === item.id)) {
          const result = await supabase.from("founder_workspace_records").upsert({ module: "strategic-intelligence", record_id: item.id, payload: item }, { onConflict: "owner_id,module,record_id" });
          if (result.error) throw result.error;
        }
      } catch { if (!cancelled) setStorageStatus("local"); }
    }
    void load();
    return () => { cancelled = true; };
  }, []);
  useEffect(() => { if (ready) localStorage.setItem("xelvyq-founder-intelligence-v1", JSON.stringify({ briefs })); }, [briefs, ready]);
  useEffect(() => {
    if (!ready || storageStatus !== "cloud") return;
    let cancelled = false;
    async function sync() {
      for (const item of briefs) {
        const { error } = await supabase.from("founder_workspace_records").upsert({ module: "strategic-intelligence", record_id: item.id, payload: item }, { onConflict: "owner_id,module,record_id" });
        if (error) { if (!cancelled) setStorageStatus("local"); break; }
      }
    }
    void sync();
    return () => { cancelled = true; };
  }, [briefs, ready, storageStatus]);
  const active = briefs.find((b) => b.id === activeId) || null;
  async function run(e: React.FormEvent) {
    e.preventDefault(); if (!question.trim() || busy) return;
    setBusy(true); setError("");
    try {
      const q = question.trim();
      const result = await research(q);
      if (!result.report) throw new Error("The research response was empty.");
      const item = { id: crypto.randomUUID(), title: q.length > 72 ? q.slice(0, 69) + "..." : q, question: q, report: result.report, sources: result.sources, createdAt: new Date().toISOString() };
      setBriefs((old) => [item, ...old]); setActiveId(item.id); setQuestion("");
    } catch (e) { setError(e instanceof Error ? e.message : "Research failed."); }
    finally { setBusy(false); }
  }
  function remove(id: string) {
    setBriefs((old) => old.filter((b) => b.id !== id));
    if (activeId === id) setActiveId("");
    if (storageStatus === "cloud") void supabase.from("founder_workspace_records").delete().eq("module", "strategic-intelligence").eq("record_id", id);
  }
  const panel: React.CSSProperties = { background: "rgba(255,255,255,.035)", border: "1px solid rgba(255,255,255,.1)", borderRadius: 16, padding: 18 };
  const muted: React.CSSProperties = { color: "#a6abc0" };
  return <main style={{ minHeight: "100vh", background: "radial-gradient(ellipse at 75% -10%,#302052 0%,#0b1020 45%,#070a12 100%)", color: "#f4f5fb", padding: "24px clamp(16px,4vw,56px) 64px", fontFamily: "Arial,sans-serif" }}>
    <div style={{ maxWidth: 1120, margin: "0 auto" }}>
      <Link href="/founder/portal/command-centre" style={{ color: "#b9bfd1", textDecoration: "none", display: "inline-flex", gap: 8, alignItems: "center", marginBottom: 28 }}><ArrowLeft size={16}/> Founder Command Centre</Link>
      <header style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 9, color: "#c5a5ff", fontSize: 10, fontWeight: 800, letterSpacing: 2 }}><BrainCircuit size={17}/> FOUNDER INTELLIGENCE / 02</div>
        <h1 style={{ fontSize: "clamp(36px,6vw,58px)", letterSpacing: -2, margin: "12px 0 8px" }}>Strategic <span style={{ color: "#aa8aff" }}>Intelligence</span></h1>
        <p style={{ ...muted, maxWidth: 760, lineHeight: 1.7 }}>Turn a business question into a structured research brief for XELVYQ AI. Use the findings to inform decisions in your Founder Portal and ORVANTA.</p>
      </header>
      <section style={{ ...panel, borderColor: "#5b4b7e", background: "linear-gradient(120deg,rgba(42,31,67,.8),rgba(17,18,29,.95))" }}>
        <div style={{ color: "#c5a5ff", fontSize: 10, fontWeight: 800, letterSpacing: 2 }}>NEW RESEARCH BRIEF</div>
        <form onSubmit={run}>
          <label htmlFor="research-question" style={{ display: "block", fontSize: 13, margin: "12px 0 7px" }}>What should XELVYQ investigate?</label>
          <textarea id="research-question" value={question} onChange={(e) => setQuestion(e.target.value)} maxLength={1200} rows={3} placeholder="Example: Compare the onboarding experience and positioning of leading AI creative platforms, and identify gaps XELVYQ AI could validate." style={{ width: "100%", boxSizing: "border-box", resize: "vertical", padding: 13, borderRadius: 10, border: "1px solid #45405b", background: "#090d19", color: "white", font: "inherit", lineHeight: 1.6 }} />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginTop: 10 }}>
            <span style={{ ...muted, fontSize: 10 }}>Research quality depends on available research tools and source coverage.</span>
            <button disabled={!question.trim() || busy} style={{ border: 0, borderRadius: 10, padding: "12px 17px", background: "#bba4ff", color: "#140d26", fontWeight: 800, cursor: busy ? "wait" : "pointer" }}>{busy ? "Researching…" : <><Search size={15} style={{ verticalAlign: "middle", marginRight: 7 }}/>Generate research brief</>}</button>
          </div>
        </form>
        {error && <p role="alert" style={{ color: "#ffaaa9", fontSize: 12 }}>{error}</p>}
      </section>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(220px,.75fr) minmax(0,1.6fr)", gap: 14, marginTop: 16, alignItems: "start" }}>
        <section style={panel}>
          <h2 style={{ fontSize: 16, margin: "0 0 12px" }}>Research library</h2>
          {!briefs.length ? <p style={{ ...muted, fontSize: 12, lineHeight: 1.6 }}>Your saved research briefs will appear here after the first run.</p> : <div style={{ display: "grid", gap: 8 }}>{briefs.map((b) => <div key={b.id} style={{ display: "flex", gap: 6, alignItems: "stretch" }}><button onClick={() => setActiveId(b.id)} style={{ flex: 1, minWidth: 0, textAlign: "left", border: "1px solid " + (activeId === b.id ? "#9b7be7" : "#343247"), borderRadius: 9, background: activeId === b.id ? "rgba(151,116,255,.14)" : "#0b1020", color: "white", padding: 10, cursor: "pointer" }}><b style={{ fontSize: 11, lineHeight: 1.5 }}>{b.title}</b><span style={{ display: "block", ...muted, fontSize: 10, marginTop: 5 }}>{new Date(b.createdAt).toLocaleDateString()}</span></button><button onClick={() => remove(b.id)} aria-label="Delete research brief" title="Delete" style={{ border: "1px solid #343247", background: "#0b1020", color: "#a6abc0", borderRadius: 8, padding: 8, cursor: "pointer" }}><Trash2 size={14}/></button></div>)}</div>}
        </section>
        <section style={{ ...panel, minHeight: 300 }}>
          {!active ? <div style={{ minHeight: 260, display: "grid", placeItems: "center", textAlign: "center" }}><div><Sparkles size={28} color="#bba4ff"/><h2 style={{ fontSize: 18 }}>Your intelligence brief appears here</h2><p style={{ ...muted, fontSize: 12 }}>Start with a market, competitor, customer or product strategy question.</p></div></div> : <><div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", borderBottom: "1px solid #343247", paddingBottom: 12 }}><div><div style={{ color: "#c5a5ff", fontSize: 10, fontWeight: 800, letterSpacing: 1 }}>RESEARCH REPORT</div><h2 style={{ fontSize: 18, margin: "7px 0" }}>{active.title}</h2><span style={{ ...muted, fontSize: 10 }}>{new Date(active.createdAt).toLocaleString()}</span></div><button onClick={() => navigator.clipboard?.writeText(active.report)} style={{ alignSelf: "start", border: "1px solid #51466a", borderRadius: 8, background: "#171326", color: "#e8ddff", padding: "8px 11px", cursor: "pointer", fontSize: 11 }}>Copy report</button></div><div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: 13, lineHeight: 1.8, color: "#e4e4ee", paddingTop: 14 }}>{active.report}</div><div style={{ marginTop: 18, paddingTop: 14, borderTop: "1px solid #343247" }}><h3 style={{ fontSize: 12, color: "#c5a5ff", letterSpacing: 1 }}>SOURCE VERIFICATION</h3><p style={{ ...muted, fontSize: 10, lineHeight: 1.6 }}>Report created {new Date(active.createdAt).toLocaleString()} (local time). This timestamp does not guarantee every underlying dataset is real-time.</p>{active.sources?.length ? <ul style={{ paddingLeft: 18, display: "grid", gap: 7 }}>{active.sources.map((source) => <li key={source.uri} style={{ fontSize: 11 }}><a href={source.uri} target="_blank" rel="noreferrer" style={{ color: "#d5c6ff", overflowWrap: "anywhere" }}>{source.title}</a></li>)}</ul> : <p style={{ color: "#ffcf91", fontSize: 11, lineHeight: 1.6 }}>No provider source links were returned with this response. Treat time-sensitive claims as unverified until checked against current primary sources.</p>}</div></>}
        </section>
      </div>
      <p style={{ ...muted, fontSize: 10, lineHeight: 1.6, marginTop: 14 }}>Storage: {storageStatus === "cloud" ? "Cloud sync connected; this browser also keeps a local backup." : storageStatus === "checking" ? "Checking cloud storage…" : "Local safety storage; cloud storage is unavailable until the database migration is applied."} AI-generated analysis is advisory; verify important facts and sources before making company decisions.</p>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}><Link href="/founder/portal/orvanta" style={{ color: "#d5c6ff", textDecoration: "none", border: "1px solid #51466a", borderRadius: 9, padding: "10px 13px", fontSize: 12 }}>Open ORVANTA</Link><Link href="/founder/portal/command-centre" style={{ color: "#d5c6ff", textDecoration: "none", border: "1px solid #51466a", borderRadius: 9, padding: "10px 13px", fontSize: 12 }}>All founder systems</Link></div>
    </div>
  </main>;
}
