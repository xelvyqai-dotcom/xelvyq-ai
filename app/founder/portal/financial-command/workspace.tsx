"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "../../../../lib/supabase/client";

type Entry = { id: string; kind: "revenue" | "expense"; amount: number; category: string; description: string; date: string; status: "planned" | "pending" | "received" | "paid"; reference?: string };
const STORAGE_KEY = "xelvyq-founder-financial-command-v1";
const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

export default function FinancialCommandWorkspace() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [storageMode, setStorageMode] = useState<"checking" | "cloud" | "local">("checking");
  const [storageMessage, setStorageMessage] = useState("Connecting to your private cloud finance register…");
  const [kind, setKind] = useState<"revenue" | "expense">("revenue");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Subscription");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<Entry["status"]>("planned");
  const [filter, setFilter] = useState<"all" | "revenue" | "expense">("all");

  useEffect(() => {
    let active = true;
    async function loadWorkspace() {
      let localEntries: Entry[] = [];
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) localEntries = parsed.filter((x) => x && typeof x.id === "string" && (x.kind === "revenue" || x.kind === "expense") && Number.isFinite(Number(x.amount)));
        }
      } catch { /* Preserve the workspace even if a local draft is malformed. */ }
      if (active) { setEntries(localEntries); setLoaded(true); }
      try {
        const supabase = createClient();
        const { data, error } = await supabase.from("founder_workspace_records")
          .select("record_id,payload").eq("module", "financial-command");
        if (error) throw error;
        const merged = new Map<string, Entry>();
        for (const row of data || []) {
          const entry = row.payload as Entry;
          if (entry && typeof entry.id === "string" && (entry.kind === "revenue" || entry.kind === "expense") && Number.isFinite(Number(entry.amount))) merged.set(entry.id, entry);
        }
        for (const entry of localEntries) if (!merged.has(entry.id)) merged.set(entry.id, entry);
        if (!active) return;
        setEntries(Array.from(merged.values()));
        setStorageMode("cloud");
        setStorageMessage("Private cloud sync is connected. Existing browser entries have been preserved and imported where needed.");
      } catch (error) {
        if (!active) return;
        setStorageMode("local");
        setStorageMessage(error instanceof Error ? "Cloud storage unavailable — your browser copy remains active. Apply the Founder shared workspace migration in Supabase to enable sync. (" + error.message + ")" : "Cloud storage unavailable — your browser copy remains active. Apply the Founder shared workspace migration in Supabase to enable sync.");
      }
    }
    void loadWorkspace();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    if (storageMode !== "cloud") return;
    const supabase = createClient();
    const rows = entries.map((entry) => ({ module: "financial-command", record_id: entry.id, payload: entry, updated_at: new Date().toISOString() }));
    if (rows.length) void supabase.from("founder_workspace_records").upsert(rows, { onConflict: "owner_id,module,record_id" })
      .then(({ error }) => {
        if (error) {
          setStorageMode("local");
          setStorageMessage("Cloud save failed. Your browser copy is preserved; check the Supabase migration and permissions.");
        }
      });
  }, [entries, loaded, storageMode]);

  async function removeEntry(id: string) {
    if (storageMode === "cloud") {
      const supabase = createClient();
      const { error } = await supabase.from("founder_workspace_records").delete().eq("module", "financial-command").eq("record_id", id);
      if (error) { setStorageMessage("Could not remove the cloud record. Please retry; your local copy is retained."); return; }
    }
    setEntries((current) => current.filter((entry) => entry.id !== id));
  }

  const totals = useMemo(() => {
    const revenue = entries.filter((x) => x.kind === "revenue" && x.status === "received").reduce((s, x) => s + x.amount, 0);
    const expenses = entries.filter((x) => x.kind === "expense" && x.status === "paid").reduce((s, x) => s + x.amount, 0);
    const expectedRevenue = entries.filter((x) => x.kind === "revenue" && x.status !== "received").reduce((s, x) => s + x.amount, 0);
    const pendingExpenses = entries.filter((x) => x.kind === "expense" && x.status !== "paid").reduce((s, x) => s + x.amount, 0);
    return { revenue, expenses, net: revenue - expenses, expectedRevenue, pendingExpenses };
  }, [entries]);

  function addEntry(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0 || !description.trim()) return;
    setEntries((current) => [{ id: crypto.randomUUID(), kind, amount: value, category, description: description.trim(), date, status }, ...current]);
    setAmount(""); setDescription(""); setStatus("planned");
  }

  function exportCsv() {
    const rows = [["Date","Type","Category","Description","Amount INR","Status","Reference"], ...entries.map((x) => [x.date,x.kind,x.category,x.description,String(x.amount),x.status,x.reference || ""])];
    const csv = rows.map((row) => row.map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(",")).join("\\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "xelvyq-financial-register.csv"; anchor.click(); URL.revokeObjectURL(url);
  }

  const visible = entries.filter((x) => filter === "all" || x.kind === filter);
  const card: React.CSSProperties = { border: "1px solid #2d2d40", background: "#11121d", borderRadius: 15, padding: 18 };
  const field: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "12px 13px", borderRadius: 9, border: "1px solid #38384c", background: "#090a13", color: "#f7f7fb", outline: "none" };
  return (
    <main style={{ minHeight: "100vh", background: "#080910", color: "#f7f7fb", padding: "clamp(20px,5vw,56px)", fontFamily: "Arial,sans-serif" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <Link href="/founder/portal/command-centre" style={{ color: "#bba4ff", textDecoration: "none", fontSize: 13 }}>← Founder Command Centre</Link>
        <header style={{ margin: "28px 0" }}>
          <p style={{ color: "#bba4ff", letterSpacing: ".18em", fontSize: 11, fontWeight: 800 }}>PRIVATE FINANCE WORKSPACE</p>
          <h1 style={{ fontSize: "clamp(34px,6vw,56px)", margin: "8px 0" }}>Financial <span style={{ color: "#bba4ff" }}>Command</span></h1>
          <p style={{ color: "#a7a8ba", lineHeight: 1.7, maxWidth: 760 }}>A founder-level register for income, operating costs, subscriptions and cash commitments. Only entries marked received or paid affect the realised totals.</p>
        </header>

        <section style={{ border: "1px solid #765d35", background: "#1b1710", borderRadius: 13, padding: 15, marginBottom: 20 }}>
          <strong style={{ color: storageMode === "cloud" ? "#8bd6b0" : "#f0ca8a", fontSize: 13 }}>{storageMode === "cloud" ? "Private cloud storage connected" : storageMode === "checking" ? "Connecting finance storage" : "Local safety mode"}</strong>
          <p style={{ color: "#d3c5ad", fontSize: 12, lineHeight: 1.65, margin: "6px 0 0" }}>{storageMessage} This remains a manual planning register; it is not connected to Razorpay, banks, invoices or tax records. Figures are not independently verified and this is not statutory accounting.</p>
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(185px,1fr))", gap: 12, marginBottom: 22 }}>
          <div style={card}><p style={{ color: "#a7a8ba", fontSize: 12, margin: 0 }}>Revenue received</p><strong style={{ display: "block", fontSize: 25, marginTop: 10 }}>{money(totals.revenue)}</strong></div>
          <div style={card}><p style={{ color: "#a7a8ba", fontSize: 12, margin: 0 }}>Expenses paid</p><strong style={{ display: "block", fontSize: 25, marginTop: 10 }}>{money(totals.expenses)}</strong></div>
          <div style={card}><p style={{ color: "#a7a8ba", fontSize: 12, margin: 0 }}>Net recorded cash movement</p><strong style={{ display: "block", fontSize: 25, marginTop: 10, color: totals.net >= 0 ? "#8bd6b0" : "#ff9b9b" }}>{money(totals.net)}</strong></div>
          <div style={card}><p style={{ color: "#a7a8ba", fontSize: 12, margin: 0 }}>Open commitments</p><strong style={{ display: "block", fontSize: 25, marginTop: 10 }}>{money(totals.expectedRevenue + totals.pendingExpenses)}</strong><span style={{ color: "#85869a", fontSize: 10 }}>Expected revenue + unpaid costs</span></div>
        </section>

        <section style={{ ...card, marginBottom: 20 }}>
          <h2 style={{ margin: "0 0 15px", fontSize: 20 }}>Record a financial entry</h2>
          <form onSubmit={addEntry} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12 }}>
            <label style={{ color: "#b7b7c8", fontSize: 12 }}>Entry type<select value={kind} onChange={(e) => { setKind(e.target.value as "revenue" | "expense"); setCategory(e.target.value === "revenue" ? "Subscription" : "Software"); setStatus("planned"); }} style={{ ...field, marginTop: 7 }}><option value="revenue">Revenue</option><option value="expense">Expense</option></select></label>
            <label style={{ color: "#b7b7c8", fontSize: 12 }}>Amount (INR)<input required type="number" min="0.01" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" style={{ ...field, marginTop: 7 }} /></label>
            <label style={{ color: "#b7b7c8", fontSize: 12 }}>Category<select value={category} onChange={(e) => setCategory(e.target.value)} style={{ ...field, marginTop: 7 }}>{(kind === "revenue" ? ["Subscription","One-time sale","Service","Other income"] : ["Software","Infrastructure","Marketing","Operations","Professional fees","Other expense"]).map((x) => <option key={x}>{x}</option>)}</select></label>
            <label style={{ color: "#b7b7c8", fontSize: 12 }}>Date<input required type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ ...field, marginTop: 7 }} /></label>
            <label style={{ color: "#b7b7c8", fontSize: 12 }}>Status<select value={status} onChange={(e) => setStatus(e.target.value as Entry["status"])} style={{ ...field, marginTop: 7 }}>{(kind === "revenue" ? ["planned","pending","received"] : ["planned","pending","paid"]).map((x) => <option key={x} value={x}>{x[0].toUpperCase()+x.slice(1)}</option>)}</select></label>
            <label style={{ color: "#b7b7c8", fontSize: 12, gridColumn: "span 2" }}>Description<input required maxLength={140} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Monthly XELVYQ AI subscription" style={{ ...field, marginTop: 7 }} /></label>
            <div style={{ display: "flex", alignItems: "end" }}><button type="submit" style={{ width: "100%", padding: 13, border: 0, borderRadius: 9, background: "#bba4ff", color: "#160f27", fontWeight: 800, cursor: "pointer" }}>Add entry</button></div>
          </form>
        </section>

        <section style={card}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
            <div><h2 style={{ margin: 0, fontSize: 20 }}>Financial register</h2><p style={{ color: "#85869a", fontSize: 11, margin: "5px 0 0" }}>{entries.length} saved entries · newest first</p></div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <select aria-label="Filter entries" value={filter} onChange={(e) => setFilter(e.target.value as typeof filter)} style={{ ...field, width: "auto" }}><option value="all">All entries</option><option value="revenue">Revenue</option><option value="expense">Expenses</option></select>
              <button onClick={exportCsv} type="button" style={{ padding: "10px 13px", border: "1px solid #51427b", borderRadius: 9, background: "#211a36", color: "#d7ccff", cursor: "pointer" }}>Export CSV</button>
            </div>
          </div>
          {visible.length === 0 ? <p style={{ color: "#85869a", padding: "25px 0", textAlign: "center" }}>No entries yet. Add your first revenue or expense above.</p> : <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 650, fontSize: 12, textAlign: "left" }}>
              <thead><tr style={{ color: "#9293a8" }}>{["Date","Type / category","Description","Amount","Status",""].map((x) => <th key={x} style={{ padding: "11px 9px", borderBottom: "1px solid #303044" }}>{x}</th>)}</tr></thead>
              <tbody>{visible.map((entry) => <tr key={entry.id}>
                <td style={{ padding: "13px 9px", borderBottom: "1px solid #252638", color: "#c5c5d4" }}>{entry.date}</td>
                <td style={{ padding: "13px 9px", borderBottom: "1px solid #252638" }}><strong style={{ color: entry.kind === "revenue" ? "#8bd6b0" : "#ffb0b0" }}>{entry.kind}</strong><div style={{ color: "#85869a", marginTop: 4 }}>{entry.category}</div></td>
                <td style={{ padding: "13px 9px", borderBottom: "1px solid #252638" }}>{entry.description}</td>
                <td style={{ padding: "13px 9px", borderBottom: "1px solid #252638", whiteSpace: "nowrap" }}>{money(entry.amount)}</td>
                <td style={{ padding: "13px 9px", borderBottom: "1px solid #252638", color: "#bdb4e8" }}>{entry.status}</td>
                <td style={{ padding: "13px 9px", borderBottom: "1px solid #252638" }}><button type="button" onClick={() => void removeEntry(entry.id)} aria-label={"Delete " + entry.description} style={{ color: "#ff9b9b", background: "transparent", border: 0, cursor: "pointer" }}>Delete</button></td>
              </tr>)}</tbody>
            </table>
          </div>}
        </section>
        <footer style={{ color: "#77798e", fontSize: 11, lineHeight: 1.7, marginTop: 18 }}>Founder-only route · Owner-scoped cloud records when configured · Payment reconciliation, audit log and accounting integrations remain future work.</footer>
      </div>
    </main>
  );
}
