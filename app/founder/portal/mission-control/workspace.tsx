"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "../../../../lib/supabase/client";

type Priority = "critical" | "high" | "normal" | "low";
type Status = "not-started" | "in-progress" | "blocked" | "complete";
type WorkItem = { id: string; title: string; objective: string; owner: string; due: string; priority: Priority; status: Status; blocker: string; createdAt: string };
const KEY = "xelvyq-founder-mission-control-v1";
const field: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "11px 12px", borderRadius: 9, border: "1px solid #39394d", background: "#090a13", color: "#f7f7fb", marginTop: 6 };
const panel: React.CSSProperties = { border: "1px solid #2d2d40", background: "#11121d", borderRadius: 14, padding: 17 };
const priorities: Priority[] = ["critical", "high", "normal", "low"];
const statuses: Status[] = ["not-started", "in-progress", "blocked", "complete"];
const statusLabel: Record<Status, string> = { "not-started": "Not started", "in-progress": "In progress", blocked: "Blocked", complete: "Complete" };

export default function MissionControlWorkspace() {
  const [items, setItems] = useState<WorkItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [storageMode, setStorageMode] = useState<"checking" | "cloud" | "local">("checking");
  const [storageMessage, setStorageMessage] = useState("Connecting to your private cloud workspace…");
  const [title, setTitle] = useState("");
  const [objective, setObjective] = useState("First 1,000 customers");
  const [owner, setOwner] = useState("Founder / CEO");
  const [due, setDue] = useState("");
  const [priority, setPriority] = useState<Priority>("high");
  const [filter, setFilter] = useState<"all" | Status>("all");

  useEffect(() => {
    let active = true;
    async function loadWorkspace() {
      let localItems: WorkItem[] = [];
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) localItems = parsed.filter((x) => x && typeof x.id === "string" && typeof x.title === "string" && statuses.includes(x.status));
        }
      } catch { /* Ignore invalid local draft data. */ }
      if (active) { setItems(localItems); setLoaded(true); }
      try {
        const supabase = createClient();
        const { data, error } = await supabase.from("founder_workspace_records")
          .select("record_id,payload").eq("module", "mission-control");
        if (error) throw error;
        const cloudItems = (data || []).map((row) => row.payload as WorkItem)
          .filter((x) => x && typeof x.id === "string" && typeof x.title === "string" && statuses.includes(x.status));
        const merged = new Map<string, WorkItem>();
        for (const item of cloudItems) merged.set(item.id, item);
        for (const item of localItems) if (!merged.has(item.id)) merged.set(item.id, item);
        const combined = Array.from(merged.values());
        if (!active) return;
        setItems(combined);
        setStorageMode("cloud");
        setStorageMessage("Private cloud sync is connected. Existing browser items have been preserved and imported where needed.");
      } catch (error) {
        if (!active) return;
        setStorageMode("local");
        setStorageMessage(error instanceof Error ? `Cloud storage unavailable — using this browser safely. Apply the Founder shared workspace migration in Supabase to enable sync. (${error.message})` : "Cloud storage unavailable — using this browser safely. Apply the Founder shared workspace migration in Supabase to enable sync.");
      }
    }
    void loadWorkspace();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(KEY, JSON.stringify(items));
    if (storageMode !== "cloud") return;
    const supabase = createClient();
    const rows = items.map((item) => ({
      module: "mission-control",
      record_id: item.id,
      payload: item,
      updated_at: new Date().toISOString(),
    }));
    if (rows.length) {
      void supabase.from("founder_workspace_records").upsert(rows, { onConflict: "owner_id,module,record_id" })
        .then(({ error }) => {
          if (error) {
            setStorageMode("local");
            setStorageMessage("Cloud save failed. Your browser copy is preserved; check the Supabase migration and permissions.");
          }
        });
    }
  }, [items, loaded, storageMode]);

  const counts = useMemo(() => ({
    total: items.length,
    complete: items.filter((x) => x.status === "complete").length,
    active: items.filter((x) => x.status === "in-progress").length,
    blocked: items.filter((x) => x.status === "blocked").length,
  }), [items]);
  const progress = counts.total ? Math.round((counts.complete / counts.total) * 100) : 0;
  const visible = items.filter((x) => filter === "all" || x.status === filter).sort((a, b) => priorities.indexOf(a.priority) - priorities.indexOf(b.priority));

  function addItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!title.trim()) return;
    setItems((current) => [{ id: crypto.randomUUID(), title: title.trim(), objective, owner, due, priority, status: "not-started", blocker: "", createdAt: new Date().toISOString() }, ...current]);
    setTitle("");
    setDue("");
  }

  async function removeItem(id: string) {\n    if (storageMode === "cloud") {\n      const supabase = createClient();\n      const { error } = await supabase.from("founder_workspace_records").delete().eq("module", "mission-control").eq("record_id", id);\n      if (error) { setStorageMessage("Could not remove the cloud record. Please retry; your local copy is retained."); return; }\n    }\n    setItems((current) => current.filter((x) => x.id !== id));\n  }\n\n  function update(id: string, patch: Partial<WorkItem>) {
    setItems((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  }

  return (
    <main style={{ minHeight: "100vh", background: "#080910", color: "#f7f7fb", padding: "clamp(20px,5vw,56px)", fontFamily: "Arial,sans-serif" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <Link href="/founder/portal/command-centre" style={{ color: "#bba4ff", textDecoration: "none", fontSize: 13 }}>← Founder Command Centre</Link>
        <header style={{ margin: "28px 0" }}>
          <p style={{ color: "#bba4ff", letterSpacing: ".18em", fontSize: 11, fontWeight: 800 }}>PRIVATE EXECUTION WORKSPACE</p>
          <h1 style={{ fontSize: "clamp(34px,6vw,56px)", margin: "8px 0" }}>Mission <span style={{ color: "#bba4ff" }}>Control</span></h1>
          <p style={{ color: "#a7a8ba", lineHeight: 1.7, maxWidth: 760 }}>Turn company objectives into owned work. Track priorities, due dates, delivery status and blockers in one founder-level execution board.</p>
        </header>

        <section style={{ border: "1px solid #765d35", background: "#1b1710", borderRadius: 12, padding: 14, marginBottom: 18 }}>
          <strong style={{ color: storageMode === "cloud" ? "#8bd6b0" : "#f0ca8a", fontSize: 12 }}>{storageMode === "cloud" ? "Private cloud storage connected" : storageMode === "checking" ? "Connecting workspace storage" : "Local safety mode"}</strong>
          <p style={{ color: "#d3c5ad", fontSize: 12, lineHeight: 1.6, margin: "5px 0 0" }}>{storageMessage}</p>
        </section>

        <section style={{ ...panel, marginBottom: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div><p style={{ color: "#a7a8ba", fontSize: 11, margin: 0 }}>PORTFOLIO COMPLETION</p><strong style={{ display: "block", fontSize: 34, marginTop: 6 }}>{progress}%</strong></div>
            <div style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
              <div><span style={{ color: "#a7a8ba", fontSize: 11 }}>Total</span><strong style={{ display: "block", fontSize: 20 }}>{counts.total}</strong></div>
              <div><span style={{ color: "#a7a8ba", fontSize: 11 }}>In progress</span><strong style={{ display: "block", fontSize: 20 }}>{counts.active}</strong></div>
              <div><span style={{ color: "#a7a8ba", fontSize: 11 }}>Blocked</span><strong style={{ display: "block", fontSize: 20, color: counts.blocked ? "#ffaaaa" : "#f7f7fb" }}>{counts.blocked}</strong></div>
              <div><span style={{ color: "#a7a8ba", fontSize: 11 }}>Completed</span><strong style={{ display: "block", fontSize: 20, color: "#8bd6b0" }}>{counts.complete}</strong></div>
            </div>
          </div>
          <div style={{ height: 8, background: "#29283a", borderRadius: 99, overflow: "hidden", marginTop: 16 }}><div style={{ height: "100%", width: progress + "%", background: "linear-gradient(90deg,#8f72d8,#c6adff)", transition: "width .2s" }} /></div>
        </section>

        <section style={{ ...panel, marginBottom: 18 }}>
          <h2 style={{ margin: "0 0 14px", fontSize: 19 }}>Create an execution item</h2>
          <form onSubmit={addItem} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12 }}>
            <label style={{ color: "#b7b7c8", fontSize: 12, gridColumn: "1 / -1" }}>Work item<input required maxLength={140} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Complete onboarding improvements" style={field} /></label>
            <label style={{ color: "#b7b7c8", fontSize: 12 }}>Company objective<select value={objective} onChange={(e) => setObjective(e.target.value)} style={field}>{["First 1,000 customers","Product reliability","Creative Studio launch","Revenue growth","Security and governance","Global brand visibility","Operations and hiring","Other"].map((x) => <option key={x}>{x}</option>)}</select></label>
            <label style={{ color: "#b7b7c8", fontSize: 12 }}>Owner<input maxLength={80} value={owner} onChange={(e) => setOwner(e.target.value)} style={field} /></label>
            <label style={{ color: "#b7b7c8", fontSize: 12 }}>Due date<input type="date" value={due} onChange={(e) => setDue(e.target.value)} style={field} /></label>
            <label style={{ color: "#b7b7c8", fontSize: 12 }}>Priority<select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} style={field}>{priorities.map((x) => <option key={x} value={x}>{x[0].toUpperCase() + x.slice(1)}</option>)}</select></label>
            <div style={{ display: "flex", alignItems: "end" }}><button type="submit" style={{ width: "100%", padding: 12, border: 0, borderRadius: 9, background: "#bba4ff", color: "#160f27", fontWeight: 800, cursor: "pointer" }}>Add to mission board</button></div>
          </form>
        </section>

        <section style={panel}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 14 }}>
            <div><h2 style={{ margin: 0, fontSize: 19 }}>Execution board</h2><p style={{ color: "#85869a", fontSize: 11, margin: "5px 0 0" }}>{visible.length} items shown · priority order</p></div>
            <select aria-label="Filter by status" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} style={{ ...field, width: "auto", marginTop: 0 }}><option value="all">All statuses</option>{statuses.map((x) => <option key={x} value={x}>{statusLabel[x]}</option>)}</select>
          </div>
          {!visible.length ? <p style={{ textAlign: "center", color: "#85869a", padding: "28px 0", fontSize: 12 }}>No work items yet. Add the first item above to start tracking delivery.</p> : <div style={{ display: "grid", gap: 10 }}>
            {visible.map((item) => <article key={item.id} style={{ border: "1px solid #2b2b3d", background: "#0d0e18", borderRadius: 12, padding: 15 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div style={{ minWidth: 180, flex: 1 }}>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}><span style={{ color: item.priority === "critical" ? "#ff9696" : item.priority === "high" ? "#e8c18b" : "#bba4ff", fontSize: 10, fontWeight: 800 }}>{item.priority.toUpperCase()} PRIORITY</span><span style={{ color: "#85869a", fontSize: 10 }}>{item.objective}</span></div>
                  <h3 style={{ fontSize: 16, margin: "8px 0" }}>{item.title}</h3>
                  <p style={{ color: "#85869a", fontSize: 11, margin: 0 }}>Owner: {item.owner || "Unassigned"} · {item.due ? "Due " + item.due : "No due date"}</p>
                </div>
                <div style={{ minWidth: 150 }}>
                  <label style={{ color: "#a7a8ba", fontSize: 10 }}>Delivery status<select value={item.status} onChange={(e) => update(item.id, { status: e.target.value as Status })} style={field}>{statuses.map((x) => <option key={x} value={x}>{statusLabel[x]}</option>)}</select></label>
                  <button type="button" onClick={() => void removeItem(item.id)} style={{ marginTop: 8, background: "transparent", border: 0, color: "#ffaaaa", cursor: "pointer", fontSize: 11 }}>Remove item</button>
                </div>
              </div>
              {item.status === "blocked" && <label style={{ display: "block", color: "#ffaaaa", fontSize: 11, marginTop: 12 }}>Blocker / dependency<textarea maxLength={500} rows={2} value={item.blocker} onChange={(e) => update(item.id, { blocker: e.target.value })} placeholder="What is preventing progress?" style={{ ...field, resize: "vertical" }} /></label>}
            </article>)}
          </div>}
        </section>
        <footer style={{ color: "#77798e", fontSize: 11, lineHeight: 1.7, marginTop: 16 }}>Founder-only workspace · Owner-scoped cloud records when configured · ORVANTA team assignments, notifications and audit history remain future integration work.</footer>
      </div>
    </main>
  );
}
