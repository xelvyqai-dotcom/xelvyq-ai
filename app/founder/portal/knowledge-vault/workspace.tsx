"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "../../../../lib/supabase/client";

type DocumentRecord = {
  id: string;
  title: string;
  category: string;
  content: string;
  tags: string[];
  created_at: string;
  updated_at: string;
};

const categories = ["General", "Company Strategy", "Policies", "Product & Technology", "Legal & Contracts", "Research", "Operations", "Brand & Marketing", "Finance"];
const panel: React.CSSProperties = { border: "1px solid #302d43", background: "#11121d", borderRadius: 15, padding: 18 };
const field: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "11px 12px", borderRadius: 9, border: "1px solid #39374d", background: "#090a13", color: "#f7f7fb", marginTop: 7, font: "inherit" };

export default function FounderKnowledgeVaultWorkspace() {
  const supabase = useMemo(() => createClient(), []);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("General");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError("");
    const { data, error: loadError } = await supabase.from("founder_knowledge_documents").select("id,title,category,content,tags,created_at,updated_at").order("updated_at", { ascending: false });
    if (loadError) {
      setError(loadError.message.includes("founder_knowledge_documents") || loadError.code === "42P01"
        ? "The secure database table is not installed yet. Apply the migration shown below in Supabase, then reload this page."
        : loadError.message);
      setDocuments([]);
    } else {
      setDocuments((data || []) as DocumentRecord[]);
    }
    setLoading(false);
  }, [supabase]);

  useEffect(() => { void loadDocuments(); }, [loadDocuments]);

  const visible = documents.filter((doc) => {
    const matchesCategory = categoryFilter === "All" || doc.category === categoryFilter;
    const haystack = (doc.title + " " + doc.content + " " + doc.tags.join(" ")).toLowerCase();
    return matchesCategory && haystack.includes(query.toLowerCase());
  });

  function resetForm() {
    setTitle(""); setCategory("General"); setContent(""); setTags(""); setEditingId(null);
  }

  function editDocument(doc: DocumentRecord) {
    setEditingId(doc.id); setTitle(doc.title); setCategory(doc.category); setContent(doc.content); setTags(doc.tags.join(", "));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveDocument(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    setSaving(true); setError("");
    const payload = { title: title.trim(), category, content: content.trim(), tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 12), updated_at: new Date().toISOString() };
    const result = editingId
      ? await supabase.from("founder_knowledge_documents").update(payload).eq("id", editingId)
      : await supabase.from("founder_knowledge_documents").insert(payload);
    if (result.error) setError(result.error.message);
    else { resetForm(); await loadDocuments(); }
    setSaving(false);
  }

  async function deleteDocument(id: string) {
    if (!window.confirm("Delete this knowledge record permanently?")) return;
    const { error: deleteError } = await supabase.from("founder_knowledge_documents").delete().eq("id", id);
    if (deleteError) setError(deleteError.message);
    else { if (editingId === id) resetForm(); await loadDocuments(); }
  }

  return (
    <main style={{ minHeight: "100vh", background: "radial-gradient(ellipse at 80% -10%,#302052 0%,#0b1020 43%,#080910 100%)", color: "#f7f7fb", padding: "clamp(20px,5vw,56px)", fontFamily: "Arial,sans-serif" }}>
      <div style={{ maxWidth: 1160, margin: "0 auto" }}>
        <Link href="/founder/portal/command-centre" style={{ color: "#bba4ff", textDecoration: "none", fontSize: 13 }}>← Founder Command Centre</Link>
        <header style={{ margin: "28px 0" }}>
          <p style={{ color: "#bba4ff", letterSpacing: ".18em", fontSize: 11, fontWeight: 800 }}>PRIVATE COMPANY KNOWLEDGE</p>
          <h1 style={{ fontSize: "clamp(34px,6vw,56px)", margin: "8px 0" }}>Founder <span style={{ color: "#bba4ff" }}>Knowledge Vault</span></h1>
          <p style={{ color: "#a7a8ba", lineHeight: 1.7, maxWidth: 760 }}>A searchable home for company knowledge: strategy, policies, product notes, research and operational reference records. Records are stored in Supabase and protected by owner-scoped row-level security.</p>
        </header>

        <section style={{ border: "1px solid #345b4c", background: "#101c19", borderRadius: 13, padding: 15, marginBottom: 20 }}>
          <strong style={{ color: "#9de0bd", fontSize: 13 }}>Private cloud storage design</strong>
          <p style={{ color: "#b9d4c8", fontSize: 12, lineHeight: 1.65, margin: "6px 0 0" }}>Each record is associated with the signed-in user. Supabase row-level security restricts reads and changes to that owner. This first release stores text records and tags; binary file uploads, team sharing and audit history are later stages.</p>
        </section>

        {error && <section role="alert" style={{ border: "1px solid #765d35", background: "#1b1710", borderRadius: 12, padding: 15, marginBottom: 18 }}>
          <strong style={{ color: "#f0ca8a", fontSize: 13 }}>Setup / database notice</strong>
          <p style={{ color: "#d3c5ad", fontSize: 12, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{error}</p>
          <p style={{ color: "#d3c5ad", fontSize: 12 }}>Migration file: <code>supabase/migrations/20261217000000_founder_knowledge_vault.sql</code></p>
          <a href="https://supabase.com/dashboard/project/_/sql/new" target="_blank" rel="noreferrer" style={{ color: "#d7ccff", fontSize: 12 }}>Open Supabase SQL Editor ↗</a>
        </section>}

        <div style={{ display: "grid", gridTemplateColumns: "minmax(270px,.82fr) minmax(0,1.45fr)", gap: 14, alignItems: "start" }}>
          <form onSubmit={saveDocument} style={panel}>
            <p style={{ color: "#bba4ff", fontSize: 10, letterSpacing: 1.5, fontWeight: 800, marginTop: 0 }}>{editingId ? "UPDATE KNOWLEDGE RECORD" : "ADD TO THE VAULT"}</p>
            <label style={{ display: "block", color: "#c5c5d4", fontSize: 12 }}>Record title<input required maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. XELVYQ AI product vision" style={field} /></label>
            <label style={{ display: "block", color: "#c5c5d4", fontSize: 12, marginTop: 12 }}>Category<select value={category} onChange={(e) => setCategory(e.target.value)} style={field}>{categories.map((item) => <option key={item}>{item}</option>)}</select></label>
            <label style={{ display: "block", color: "#c5c5d4", fontSize: 12, marginTop: 12 }}>Knowledge / notes<textarea maxLength={50000} rows={9} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write the approved reference, policy, decision context or research notes…" style={{ ...field, resize: "vertical", lineHeight: 1.6 }} /></label>
            <label style={{ display: "block", color: "#c5c5d4", fontSize: 12, marginTop: 12 }}>Tags<input maxLength={300} value={tags} onChange={(e) => setTags(e.target.value)} placeholder="strategy, product, approved" style={field} /></label>
            <button disabled={saving} type="submit" style={{ width: "100%", marginTop: 15, padding: 13, border: 0, borderRadius: 9, background: "#bba4ff", color: "#160f27", fontWeight: 800, cursor: saving ? "wait" : "pointer" }}>{saving ? "Saving…" : editingId ? "Save changes" : "Save to Knowledge Vault"}</button>
            {editingId && <button type="button" onClick={resetForm} style={{ width: "100%", marginTop: 8, padding: 11, border: "1px solid #51466a", borderRadius: 9, background: "transparent", color: "#d7ccff", cursor: "pointer" }}>Cancel edit</button>}
          </form>

          <section style={{ display: "grid", gap: 12 }}>
            <div style={panel}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
                <div><p style={{ color: "#bba4ff", fontSize: 10, letterSpacing: 1.5, fontWeight: 800, margin: 0 }}>KNOWLEDGE INDEX</p><h2 style={{ fontSize: 20, margin: "6px 0 0" }}>{documents.length} saved records</h2></div>
                <button type="button" onClick={() => void loadDocuments()} style={{ border: "1px solid #51466a", borderRadius: 8, padding: "9px 12px", color: "#d7ccff", background: "#211a36", cursor: "pointer" }}>Refresh</button>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(130px,.55fr)", gap: 8, marginTop: 14 }}>
                <input aria-label="Search knowledge" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search title, notes or tags…" style={{ ...field, marginTop: 0 }} />
                <select aria-label="Filter category" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} style={{ ...field, marginTop: 0 }}><option>All</option>{categories.map((item) => <option key={item}>{item}</option>)}</select>
              </div>
            </div>
            {loading ? <div style={{ ...panel, color: "#a7a8ba" }}>Loading your private knowledge records…</div> : visible.length === 0 ? <div style={{ ...panel, textAlign: "center", padding: 38 }}><div style={{ color: "#bba4ff", fontSize: 28 }}>⌕</div><h3 style={{ margin: "8px 0" }}>No matching records</h3><p style={{ color: "#85869a", fontSize: 12 }}>Create your first record or adjust the search and category filter.</p></div> : visible.map((doc) => <article key={doc.id} style={panel}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, alignItems: "flex-start" }}>
                <div><span style={{ color: "#bba4ff", fontSize: 10, fontWeight: 800, letterSpacing: 1 }}>{doc.category.toUpperCase()}</span><h3 style={{ fontSize: 17, margin: "7px 0" }}>{doc.title}</h3></div>
                <div style={{ display: "flex", gap: 7 }}><button type="button" onClick={() => editDocument(doc)} style={{ border: "1px solid #51466a", borderRadius: 7, background: "#211a36", color: "#d7ccff", padding: "7px 10px", cursor: "pointer" }}>Edit</button><button type="button" onClick={() => void deleteDocument(doc.id)} style={{ border: "1px solid #654044", borderRadius: 7, background: "#241619", color: "#ffb0b0", padding: "7px 10px", cursor: "pointer" }}>Delete</button></div>
              </div>
              {doc.content && <p style={{ color: "#c5c5d4", fontSize: 12, lineHeight: 1.75, whiteSpace: "pre-wrap", overflowWrap: "anywhere", maxHeight: 220, overflow: "auto" }}>{doc.content}</p>}
              {doc.tags?.length > 0 && <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{doc.tags.map((tag) => <span key={tag} style={{ border: "1px solid #3c3652", background: "#1a1726", color: "#c9b8ff", borderRadius: 20, padding: "4px 8px", fontSize: 10 }}>{tag}</span>)}</div>}
              <p style={{ color: "#77798e", fontSize: 10, marginBottom: 0 }}>Updated {new Date(doc.updated_at).toLocaleString()}</p>
            </article>)}
          </section>
        </div>
        <footer style={{ color: "#77798e", fontSize: 11, lineHeight: 1.7, marginTop: 20 }}>Founder-only route · Supabase cloud records · Row-level security migration required · File attachments, shared team access and audit events are not enabled in this stage.</footer>
      </div>
    </main>
  );
}
