"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { createClient } from "../../../../lib/supabase/client";

type ControlStatus = "not-reviewed" | "in-progress" | "verified" | "needs-action";
type Control = { id: string; area: string; title: string; guidance: string; status: ControlStatus; owner: string; reviewDate: string; evidence: string };
type Incident = { id: string; date: string; severity: "low" | "medium" | "high" | "critical"; title: string; details: string; status: "open" | "investigating" | "resolved" };
const KEY = "xelvyq-founder-security-governance-v1";
const initialControls: Control[] = [
  { id: "identity", area: "Identity & access", title: "Founder/admin allowlist review", guidance: "Confirm XELVYQ_ADMIN_EMAILS contains only intended founder administrators. Review access after role or account changes.", status: "not-reviewed", owner: "Founder", reviewDate: "", evidence: "" },
  { id: "mfa", area: "Identity & access", title: "Multi-factor authentication", guidance: "Enable MFA with the identity provider for every privileged account; verify recovery methods are protected.", status: "not-reviewed", owner: "Founder", reviewDate: "", evidence: "" },
  { id: "least-privilege", area: "Identity & access", title: "Least-privilege permissions", guidance: "Check that service keys, admin routes and connected apps use only the permissions they require.", status: "not-reviewed", owner: "Founder", reviewDate: "", evidence: "" },
  { id: "secrets", area: "Application security", title: "Secrets and environment variables", guidance: "Keep secrets server-side, rotate exposed credentials, and never commit .env files or service-role keys.", status: "not-reviewed", owner: "Founder", reviewDate: "", evidence: "" },
  { id: "headers", area: "Application security", title: "Production security headers", guidance: "Verify CSP, HSTS, frame protection, content-type protection and referrer policy on the live domain.", status: "not-reviewed", owner: "Founder", reviewDate: "", evidence: "" },
  { id: "rls", area: "Data protection", title: "Supabase row-level security", guidance: "Review RLS policies for every user-facing table. Test both authorized and unauthorized access paths.", status: "not-reviewed", owner: "Founder", reviewDate: "", evidence: "" },
  { id: "backup", area: "Data protection", title: "Backup and restore readiness", guidance: "Confirm database backup coverage, retention and a tested restore procedure before relying on recovery.", status: "not-reviewed", owner: "Founder", reviewDate: "", evidence: "" },
  { id: "retention", area: "Data protection", title: "Data retention and deletion", guidance: "Document what personal data is stored, retention periods, account deletion behavior and legal obligations.", status: "not-reviewed", owner: "Founder", reviewDate: "", evidence: "" },
  { id: "monitoring", area: "Response readiness", title: "Error and security monitoring", guidance: "Confirm production logs, alert ownership and a way to investigate suspicious authentication or API activity.", status: "not-reviewed", owner: "Founder", reviewDate: "", evidence: "" },
  { id: "response", area: "Response readiness", title: "Incident response procedure", guidance: "Keep a response contact, containment steps, evidence preservation and user-notification decision process documented.", status: "not-reviewed", owner: "Founder", reviewDate: "", evidence: "" },
];
const statusLabel: Record<ControlStatus, string> = { "not-reviewed": "Not reviewed", "in-progress": "In progress", verified: "Verified", "needs-action": "Needs action" };
const inputStyle: React.CSSProperties = { width: "100%", boxSizing: "border-box", padding: "10px 11px", borderRadius: 8, border: "1px solid #39394d", background: "#090a13", color: "#f7f7fb", marginTop: 5 };
const panel: React.CSSProperties = { border: "1px solid #2d2d40", background: "#11121d", borderRadius: 14, padding: 17 };

export default function SecurityGovernanceWorkspace() {
  const [controls, setControls] = useState<Control[]>(initialControls);
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState("all");
  const [incidentTitle, setIncidentTitle] = useState("");
  const [incidentDetails, setIncidentDetails] = useState("");
  const [severity, setSeverity] = useState<Incident["severity"]>("medium");
  const [storageStatus, setStorageStatus] = useState<"checking" | "cloud" | "local">("checking");
  const supabase = createClient();

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (Array.isArray(data.controls)) {
          const saved = new Map(data.controls.map((item: Control) => [item.id, item]));
          setControls(initialControls.map((item) => ({ ...item, ...(saved.get(item.id) || {}) })));
        }
        if (Array.isArray(data.incidents)) setIncidents(data.incidents.filter((x: Incident) => x && typeof x.id === "string" && typeof x.title === "string"));
      }
    } catch { /* Ignore malformed local draft data. */ }
    setLoaded(true);
    let cancelled = false;
    async function loadCloud() {
      try {
        const { data, error } = await supabase.from("founder_workspace_records").select("record_id,payload").eq("module", "security-governance");
        if (error) throw error;
        const controlsRow = (data || []).find((x: { record_id: string }) => x.record_id === "controls");
        const incidentsRow = (data || []).find((x: { record_id: string }) => x.record_id === "incidents");
        let mergedControls = initialControls;
        let mergedIncidents: Incident[] = [];
        if (controlsRow?.payload && Array.isArray(controlsRow.payload)) {
          const cloudControls = controlsRow.payload as Control[];
          mergedControls = initialControls.map((item) => ({ ...item, ...(cloudControls.find((x) => x.id === item.id) || {}) }));
        }
        if (incidentsRow?.payload && Array.isArray(incidentsRow.payload)) mergedIncidents = incidentsRow.payload as Incident[];
        try {
          const raw = localStorage.getItem(KEY);
          if (raw) {
            const local = JSON.parse(raw);
            if (Array.isArray(local.controls)) mergedControls = mergedControls.map((item) => {
              const cloudHasRecord = !!controlsRow?.payload && (controlsRow.payload as Control[]).some((x) => x.id === item.id);
              const localItem = (local.controls as Control[]).find((x) => x.id === item.id);
              return !cloudHasRecord && localItem ? { ...item, ...localItem } : item;
            });
            if (Array.isArray(local.incidents)) {
              for (const incident of local.incidents as Incident[]) if (!mergedIncidents.some((x) => x.id === incident.id)) mergedIncidents.push(incident);
            }
          }
        } catch { /* Keep the valid cloud data if a local draft is malformed. */ }
        if (!cancelled) {
          setControls(mergedControls);
          setIncidents(mergedIncidents);
          setStorageStatus("cloud");
        }
        const syncResult = await Promise.all([
          supabase.from("founder_workspace_records").upsert({ module: "security-governance", record_id: "controls", payload: mergedControls }, { onConflict: "owner_id,module,record_id" }),
          supabase.from("founder_workspace_records").upsert({ module: "security-governance", record_id: "incidents", payload: mergedIncidents }, { onConflict: "owner_id,module,record_id" }),
        ]);
        if (syncResult.some((result) => result.error)) throw new Error("Could not merge local security records into cloud storage.");
      } catch { if (!cancelled) setStorageStatus("local"); }
    }
    void loadCloud();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    if (loaded) localStorage.setItem(KEY, JSON.stringify({ controls, incidents }));
  }, [controls, incidents, loaded]);
  useEffect(() => {
    if (!loaded || storageStatus !== "cloud") return;
    let cancelled = false;
    async function sync() {
      const results = await Promise.all([
        supabase.from("founder_workspace_records").upsert({ module: "security-governance", record_id: "controls", payload: controls }, { onConflict: "owner_id,module,record_id" }),
        supabase.from("founder_workspace_records").upsert({ module: "security-governance", record_id: "incidents", payload: incidents }, { onConflict: "owner_id,module,record_id" }),
      ]);
      if (!cancelled && results.some((result) => result.error)) setStorageStatus("local");
    }
    void sync();
    return () => { cancelled = true; };
  }, [controls, incidents, loaded, storageStatus]);

  const summary = useMemo(() => ({
    total: controls.length,
    verified: controls.filter((x) => x.status === "verified").length,
    action: controls.filter((x) => x.status === "needs-action").length,
    open: incidents.filter((x) => x.status !== "resolved").length,
  }), [controls, incidents]);
  const visible = controls.filter((x) => filter === "all" || x.area === filter);
  function updateControl(id: string, patch: Partial<Control>) {
    setControls((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));
  }
  function addIncident(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!incidentTitle.trim()) return;
    setIncidents((current) => [{ id: crypto.randomUUID(), date: new Date().toISOString().slice(0, 10), severity, title: incidentTitle.trim(), details: incidentDetails.trim(), status: "open" }, ...current]);
    setIncidentTitle("");
    setIncidentDetails("");
    setSeverity("medium");
  }
  function exportRegister() {
    const rows = [["Control ID","Area","Control","Status","Owner","Review date","Evidence"], ...controls.map((x) => [x.id,x.area,x.title,x.status,x.owner,x.reviewDate,x.evidence])];
    const csv = rows.map((row) => row.map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "xelvyq-security-control-register.csv"; anchor.click(); URL.revokeObjectURL(url);
  }

  return (
    <main style={{ minHeight: "100vh", background: "#080910", color: "#f7f7fb", padding: "clamp(20px,5vw,56px)", fontFamily: "Arial,sans-serif" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <Link href="/founder/portal/command-centre" style={{ color: "#bba4ff", textDecoration: "none", fontSize: 13 }}>← Founder Command Centre</Link>
        <header style={{ margin: "28px 0" }}>
          <p style={{ color: "#bba4ff", letterSpacing: ".18em", fontSize: 11, fontWeight: 800 }}>PRIVATE FOUNDER CONTROL ROOM</p>
          <h1 style={{ fontSize: "clamp(34px,6vw,56px)", margin: "8px 0" }}>Security <span style={{ color: "#bba4ff" }}>& Governance</span></h1>
          <p style={{ color: "#a7a8ba", lineHeight: 1.7, maxWidth: 760 }}>A founder's control register for access reviews, application safeguards, data protection and incident readiness. Record evidence and review ownership instead of relying on assumptions.</p>
        </header>

        <section style={{ border: "1px solid #51427b", background: "#171326", borderRadius: 12, padding: 12, marginBottom: 14, color: "#d7ccff", fontSize: 12 }}>Storage: {storageStatus === "cloud" ? "Cloud sync connected; local backup enabled." : storageStatus === "checking" ? "Checking cloud storage…" : "Local safety storage; apply the shared workspace migration to enable cloud sync."}</section>
        <section style={{ border: "1px solid #765d35", background: "#1b1710", borderRadius: 12, padding: 14, marginBottom: 18 }}>
          <strong style={{ color: "#f0ca8a", fontSize: 12 }}>Important — tracking is not enforcement</strong>
          <p style={{ color: "#d3c5ad", fontSize: 12, lineHeight: 1.65, margin: "5px 0 0" }}>This module is a checklist and incident register saved in this browser only. It does not scan the application, change security settings, enforce access policies, create an immutable audit log or certify compliance. Mark a control “Verified” only after you have independently tested it and recorded evidence.</p>
        </section>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(170px,1fr))", gap: 12, marginBottom: 20 }}>
          <div style={panel}><span style={{ color: "#a7a8ba", fontSize: 11 }}>Controls tracked</span><strong style={{ display: "block", fontSize: 27, marginTop: 7 }}>{summary.total}</strong></div>
          <div style={panel}><span style={{ color: "#a7a8ba", fontSize: 11 }}>Marked verified</span><strong style={{ display: "block", fontSize: 27, marginTop: 7, color: "#8bd6b0" }}>{summary.verified}</strong></div>
          <div style={panel}><span style={{ color: "#a7a8ba", fontSize: 11 }}>Needs action</span><strong style={{ display: "block", fontSize: 27, marginTop: 7, color: "#ffb0a0" }}>{summary.action}</strong></div>
          <div style={panel}><span style={{ color: "#a7a8ba", fontSize: 11 }}>Open incidents</span><strong style={{ display: "block", fontSize: 27, marginTop: 7 }}>{summary.open}</strong></div>
        </section>

        <section style={{ ...panel, marginBottom: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
            <div><h2 style={{ margin: 0, fontSize: 20 }}>Security control register</h2><p style={{ color: "#85869a", fontSize: 11, margin: "5px 0 0" }}>Review each control, assign an owner and attach an evidence reference.</p></div>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <select aria-label="Filter controls" value={filter} onChange={(e) => setFilter(e.target.value)} style={{ ...inputStyle, width: "auto", margin: 0 }}>
                <option value="all">All areas</option>{[...new Set(controls.map((x) => x.area))].map((x) => <option key={x}>{x}</option>)}
              </select>
              <button type="button" onClick={exportRegister} style={{ padding: "10px 13px", border: "1px solid #51427b", borderRadius: 8, background: "#211a36", color: "#d7ccff", cursor: "pointer" }}>Export CSV</button>
            </div>
          </div>
          <div style={{ display: "grid", gap: 11 }}>
            {visible.map((control) => <article key={control.id} style={{ border: "1px solid #292a3b", borderRadius: 11, background: "#0d0e18", padding: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div style={{ flex: 1, minWidth: 220 }}>
                  <span style={{ color: "#bba4ff", fontSize: 10, fontWeight: 800 }}>{control.area.toUpperCase()}</span>
                  <h3 style={{ fontSize: 15, margin: "6px 0" }}>{control.title}</h3>
                  <p style={{ color: "#a7a8ba", fontSize: 12, lineHeight: 1.6, margin: 0 }}>{control.guidance}</p>
                </div>
                <label style={{ color: "#a7a8ba", fontSize: 11, minWidth: 145 }}>Review status
                  <select value={control.status} onChange={(e) => updateControl(control.id, { status: e.target.value as ControlStatus })} style={inputStyle}>{Object.entries(statusLabel).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select>
                </label>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: 10, marginTop: 12 }}>
                <label style={{ color: "#a7a8ba", fontSize: 11 }}>Owner<input maxLength={80} value={control.owner} onChange={(e) => updateControl(control.id, { owner: e.target.value })} style={inputStyle} /></label>
                <label style={{ color: "#a7a8ba", fontSize: 11 }}>Last review date<input type="date" value={control.reviewDate} onChange={(e) => updateControl(control.id, { reviewDate: e.target.value })} style={inputStyle} /></label>
                <label style={{ color: "#a7a8ba", fontSize: 11, gridColumn: "span 2" }}>Evidence reference / follow-up<textarea rows={2} maxLength={500} value={control.evidence} onChange={(e) => updateControl(control.id, { evidence: e.target.value })} placeholder="Add a test result, ticket ID or document reference — do not paste secrets." style={{ ...inputStyle, resize: "vertical" }} /></label>
              </div>
            </article>)}
          </div>
        </section>

        <section style={{ ...panel, marginBottom: 18 }}>
          <h2 style={{ margin: "0 0 6px", fontSize: 20 }}>Incident register</h2>
          <p style={{ color: "#85869a", fontSize: 11, margin: "0 0 14px" }}>Record security events and track their investigation state. Do not enter passwords, tokens or sensitive personal data.</p>
          <form onSubmit={addIncident} style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(180px,1fr))", gap: 10 }}>
            <label style={{ color: "#a7a8ba", fontSize: 11, gridColumn: "1 / -1" }}>Incident title<input required maxLength={140} value={incidentTitle} onChange={(e) => setIncidentTitle(e.target.value)} placeholder="Short factual summary" style={inputStyle} /></label>
            <label style={{ color: "#a7a8ba", fontSize: 11 }}>Severity<select value={severity} onChange={(e) => setSeverity(e.target.value as Incident["severity"])} style={inputStyle}>{["low","medium","high","critical"].map((x) => <option key={x}>{x}</option>)}</select></label>
            <label style={{ color: "#a7a8ba", fontSize: 11, gridColumn: "span 2" }}>Details / action taken<textarea rows={2} maxLength={1000} value={incidentDetails} onChange={(e) => setIncidentDetails(e.target.value)} placeholder="Describe impact, containment and next action." style={{ ...inputStyle, resize: "vertical" }} /></label>
            <div style={{ display: "flex", alignItems: "end" }}><button type="submit" style={{ width: "100%", padding: 12, border: 0, borderRadius: 8, background: "#bba4ff", color: "#160f27", fontWeight: 800, cursor: "pointer" }}>Log incident</button></div>
          </form>
          <div style={{ display: "grid", gap: 9, marginTop: 15 }}>
            {incidents.length === 0 ? <p style={{ color: "#85869a", textAlign: "center", padding: 15, fontSize: 12 }}>No incidents recorded in this browser.</p> : incidents.map((incident) => <article key={incident.id} style={{ border: "1px solid #292a3b", borderRadius: 10, padding: 13, background: "#0d0e18" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}><div><span style={{ color: "#bba4ff", fontSize: 10 }}>{incident.severity.toUpperCase()} · {incident.date}</span><h3 style={{ fontSize: 14, margin: "5px 0" }}>{incident.title}</h3><p style={{ color: "#a7a8ba", fontSize: 12, margin: 0, lineHeight: 1.5 }}>{incident.details || "No additional details recorded."}</p></div>
                <label style={{ color: "#a7a8ba", fontSize: 11 }}>Status<select value={incident.status} onChange={(e) => setIncidents((current) => current.map((x) => x.id === incident.id ? { ...x, status: e.target.value as Incident["status"] } : x))} style={inputStyle}><option value="open">Open</option><option value="investigating">Investigating</option><option value="resolved">Resolved</option></select></label>
              </div>
              <button type="button" onClick={() => setIncidents((current) => current.filter((x) => x.id !== incident.id))} style={{ marginTop: 8, color: "#ffaaaa", border: 0, background: "transparent", cursor: "pointer", fontSize: 11 }}>Remove record</button>
            </article>)}
          </div>
        </section>
        <footer style={{ color: "#77798e", fontSize: 11, lineHeight: 1.7 }}>Founder-only route · Browser-local register · No live security scan, policy enforcement, immutable audit trail or compliance certification is performed by this module.</footer>
      </div>
    </main>
  );
}
