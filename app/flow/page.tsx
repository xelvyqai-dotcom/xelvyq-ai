"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Circle, Download, LoaderCircle, Pause, Play, Plus, RefreshCw, Sparkles, Workflow, X } from "lucide-react";

type Step = { title: string; purpose: string; instruction: string; approvalRequired: boolean; status: "queued" | "running" | "done" | "error"; output?: string };
type Plan = { title: string; outcome: string; steps: Omit<Step, "status">[]; risks?: string[] };

const examples = ["Research a market and create a launch strategy", "Build a complete brand identity and content calendar", "Analyze a business idea and produce an investor-ready plan", "Plan and write a high-converting product campaign"];

async function askAI(prompt: string, research = false) {
  // FLOW has its own generous budget, while staying below the chat API limit.
  if (prompt.length > 28_000) {
    throw new Error("This workflow step is too large to send safely. Reduce its instructions or context and try again.");
  }

  const body = new FormData();
  body.append("messages", JSON.stringify([{ role: "user", content: prompt }]));
  body.append("research", research ? "true" : "false");
  body.append("flowMode", "true");
  body.append("responseStyle", "Detailed");
  body.append("language", "English");

  let response: Response | null = null;
  let lastError = "XELVYQ FLOW couldn't complete this step.";
  let retryDelayMs = 900;
  // Respect server Retry-After guidance (especially the 30-second rate-limit window).
  // A fast retry against a throttled provider only makes the failure more likely.
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 48_000);
    try {
      response = await fetch("/api/chat", { method: "POST", body, signal: controller.signal, cache: "no-store" });
      if (response.ok) break;
      const data = await response.json().catch(() => ({}));
      lastError = data.error || lastError;
      const retryable = response.status === 408 || response.status === 429 || response.status >= 500;
      if (!retryable || attempt === 1) throw new Error(lastError);
      const retryAfter = Number(response.headers.get("Retry-After"));
      retryDelayMs = Number.isFinite(retryAfter) && retryAfter > 0
        ? Math.min(30_000, Math.max(1_000, retryAfter * 1_000))
        : 1_500 * (attempt + 1);
    } catch (error) {
      if (error instanceof Error && error.name === "AbortError") lastError = "This workflow step timed out. Retry the step; your completed steps are preserved.";
      else if (error instanceof Error) lastError = error.message;
      if (attempt === 1 || (response && ![408, 429, 500, 502, 503, 504].includes(response.status))) {
        throw new Error(lastError);
      }
    } finally {
      window.clearTimeout(timeout);
    }
    await new Promise(resolve => window.setTimeout(resolve, retryDelayMs));
  }

  if (!response?.ok) throw new Error(lastError);
  if (!response.body) throw new Error("Streaming is unavailable in this browser.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "", output = "";
  const sources = new Map<string, string>();

  const consumeEvent = (event: string) => {
    const dataLines = event.split("\n").filter(line => line.startsWith("data:")).map(line => line.slice(5).trim());
    if (!dataLines.length) return;
    const raw = dataLines.join("\n");
    if (!raw || raw === "[DONE]") return;
    try {
      const chunk = JSON.parse(raw);
      output += chunk?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("") || "";
      const grounding = chunk?.candidates?.[0]?.groundingMetadata?.groundingChunks;
      if (Array.isArray(grounding)) for (const item of grounding) {
        const uri = item?.web?.uri;
        if (typeof uri === "string" && uri.startsWith("https://")) {
          sources.set(uri, typeof item.web.title === "string" ? item.web.title : uri);
        }
      }
    } catch { /* Ignore keepalives and incomplete events; process the final buffer below. */ }
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
      const events = buffer.split("\n\n");
      buffer = events.pop() || "";
      for (const event of events) consumeEvent(event);
    }
    buffer += decoder.decode();
    if (buffer.trim()) consumeEvent(buffer);
  } finally {
    reader.releaseLock();
  }

  const answer = output.trim();
  if (!answer) throw new Error("The AI returned an empty result for this workflow step. Retry this step; completed work is preserved.");
  const retrievedAt = new Date().toISOString();
  if (sources.size) {
    const sourceList = [...sources.entries()].slice(0, 12).map(([url, title], index) => (index + 1) + ". " + title + " — " + url).join("\n");
    return answer + "\n\nLIVE RESEARCH SOURCES\nRetrieved by XELVYQ FLOW: " + retrievedAt + " (UTC)\n" + sourceList + "\n\nFreshness note: Powered by live market research and current data sources, with source links and retrieval timestamps. Market prices are subject to provider availability and update frequency; tick-by-tick pricing requires a dedicated real-time market-data feed.";
  }
  return answer + "\n\nLIVE RESEARCH STATUS\nWeb research was requested at " + retrievedAt + " (UTC), but this response contained no verifiable source links. Treat current figures as unverified, not live market data.";
}
function parsePlan(raw: string): Plan {
  const cleaned = raw.replace(/^\s*```(?:json)?/i, "").replace(/```\s*$/, "").trim();
  const start = cleaned.indexOf("{"), end = cleaned.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("The workflow plan was not returned in the expected format. Try again.");
  const value = JSON.parse(cleaned.slice(start, end + 1)) as Plan;
  if (typeof value.title !== "string" || !value.title.trim() || typeof value.outcome !== "string" || !value.outcome.trim() || !Array.isArray(value.steps) || value.steps.length < 2) throw new Error("The AI returned an incomplete workflow. Please regenerate it.");
  const steps = value.steps.slice(0, 9).map(step => ({
    title: String(step.title || "").trim().slice(0, 120),
    purpose: String(step.purpose || "").trim().slice(0, 500),
    instruction: String(step.instruction || "").trim().slice(0, 1800),
    approvalRequired: Boolean(step.approvalRequired),
  }));
  if (steps.some(step => !step.title || !step.instruction)) throw new Error("The AI returned a workflow step without a title or instruction. Please regenerate it.");
  const risks = Array.isArray(value.risks) ? value.risks.slice(0, 8).map(item => String(item).trim().slice(0, 400)).filter(Boolean) : [];
  return { title: value.title.trim().slice(0, 120), outcome: value.outcome.trim().slice(0, 800), steps, risks };
}

export default function FlowPage() {
  const [goal, setGoal] = useState("");
  const [context, setContext] = useState("");
  const [plan, setPlan] = useState<Plan | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  const [busy, setBusy] = useState(false);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState("");
  const [active, setActive] = useState(-1);
  const [completed, setCompleted] = useState(false);
  const progress = useMemo(() => steps.length ? Math.round(steps.filter(s => s.status === "done").length / steps.length * 100) : 0, [steps]);

  async function createPlan() {
    if (!goal.trim() || busy) return;
    if (goal.trim().length > 1200) { setError("Please keep the goal under 1,200 characters."); return; }
    if (context.trim().length > 2000) { setError("Please keep project context under 2,000 characters."); return; }
    setBusy(true); setError(""); setPlan(null); setSteps([]); setActive(-1); setCompleted(false); setPaused(false);
    try {
      const raw = await askAI(`You are XELVYQ FLOW, an expert task-planning and delivery engine. Convert the user's goal into an execution plan that will run immediately after planning. The plan is not the final answer: every step must produce a concrete, useful deliverable that contributes to completing the requested outcome. For complex or multi-part work, use 7 to 9 well-scoped steps; for medium work use 4 to 6; use fewer only for genuinely simple requests. Do not dilute complex requests into generic advice. Return ONLY valid JSON with this exact shape: {"title":"short workflow name","outcome":"specific final deliverable","steps":[{"title":"action title","purpose":"why this step matters","instruction":"detailed self-contained instruction for the execution agent","approvalRequired":false}],"risks":["risk and mitigation"]}. Create 5 to 9 sequential steps for substantial goals (use fewer only for genuinely simple goals). Each step must have a measurable deliverable and a clear hand-off to the next step. Include discovery, evidence gathering, strategy, execution, an explicit independent quality-assurance/revision step, and final packaging. Make QA test earlier deliverables against the user goal, factual accuracy, completeness, consistency, usability and risks; require corrections before final packaging. Mark approvalRequired true only for actions that would send, publish, spend money, modify an external account, or disclose private data; never perform those actions automatically. Use connected live web search for research steps. Prioritise current primary sources and include source URLs, publication or update dates, and the retrieval timestamp. Separate current facts from historical reports, estimates, forecasts and assumptions. Do not invent facts, source links, or completed external actions. If search cannot verify freshness, label the information as unverified or historical. Goal: ${goal.trim()}\nAdditional context: ${context.trim() || "None provided"}`, /\b(research|market|competitor|latest|current|today|news|trend|pricing|statistics|live data)\b/i.test(goal));
      const parsed = parsePlan(raw);
      const initialSteps: Step[] = parsed.steps.map(step => ({ ...step, status: "queued" }));
      setPlan(parsed);
      setSteps(initialSteps);
      // Move directly from planning into execution so FLOW delivers work, not only a blueprint.
      await runWorkflow(undefined, parsed, initialSteps, true);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create the workflow."); }
    finally { setBusy(false); }
  }

  async function runWorkflow(approvedIndex?: number, workflowPlan: Plan | null = plan, workflowSteps: Step[] = steps, continueWhileBusy = false) {
    if (!workflowPlan || (busy && !continueWhileBusy)) return;
    setPaused(false); setBusy(true); setError(""); setCompleted(false);
    const nextSteps = [...workflowSteps];
    if (approvedIndex !== undefined && nextSteps[approvedIndex]) nextSteps[approvedIndex] = { ...nextSteps[approvedIndex], approvalRequired: false };
    try {
      for (let i = 0; i < nextSteps.length; i++) {
        if (nextSteps[i].status === "done") continue;
        setActive(i);
        if (nextSteps[i].approvalRequired) {
          setPaused(true);
          setError("Review this step. Approving it allows XELVYQ FLOW to generate its written deliverable; it does not authorize an external action.");
          break;
        }
        nextSteps[i] = { ...nextSteps[i], status: "running" }; setSteps([...nextSteps]);
        // Carry the four most recent completed deliverables with bounded excerpts.
        // This preserves useful working context without sending the full transcript.
        const prior = nextSteps.slice(0, i).filter(s => s.status === "done").slice(-4)
          .map((s, n) => `PRIOR DELIVERABLE ${n + 1}: ${s.title}\n${(s.output || "").slice(0, 2400)}`).join("\n\n");
        const output = await askAI(`You are XELVYQ FLOW: an expert execution engine, not a generic suggestion generator. Complete only the current step and produce a substantial, directly usable deliverable. Think through dependencies, constraints and edge cases before writing. Use the connected live web-search capability whenever facts may have changed or research is requested. Prioritise recent credible primary sources and current official data. Include source URLs, publication or update dates where available, and a retrieval timestamp. Distinguish live observations, delayed quotes, estimates, forecasts and historical reports. Never present an old report as current. If freshness cannot be verified, say so clearly. Tick-by-tick prices require a licensed real-time market-data API; do not fabricate one. Do not claim to have changed external systems. Do not hide uncertainty. Separate verified facts, reasoned analysis and recommendations. Before returning, run a quality-control pass: check that the deliverable answers the exact instruction, is internally consistent, contains no invented data or citations, respects constraints, identifies assumptions and risks, and is actionable for the next step. Correct weaknesses before presenting the final deliverable. Use clear headings, concise tables or numbered actions where they improve usability.\nOVERALL GOAL: ${goal.slice(0, 1200)}\nFINAL OUTCOME: ${workflowPlan.outcome.slice(0, 800)}\nCURRENT STEP: ${nextSteps[i].title}\nPURPOSE: ${nextSteps[i].purpose.slice(0, 500)}\nINSTRUCTIONS: ${nextSteps[i].instruction.slice(0, 1800)}\nPRIOR STEP DELIVERABLES (most recent first):\n${prior || "This is the first step."}\nReturn the finished deliverable, then add a short "Quality check" section listing what you verified and any remaining limitations. Make the output useful as direct input to the next step.`, /\b(research|market|competitor|latest|current|today|news|trend|pricing|statistics|live data|web search|source URLs)\b/i.test(nextSteps[i].title + " " + nextSteps[i].purpose + " " + nextSteps[i].instruction));
        if (!output.trim()) throw new Error(`Step "${nextSteps[i].title}" returned an empty result. Retry this step.`);
        nextSteps[i] = { ...nextSteps[i], status: "done", output };
        setSteps([...nextSteps]);
      }
      if (nextSteps.every(s => s.status === "done")) setCompleted(true);
    } catch (e) {
      const failed = nextSteps.findIndex(s => s.status === "running");
      if (failed >= 0) nextSteps[failed] = { ...nextSteps[failed], status: "error" };
      setSteps([...nextSteps]);
      const message = e instanceof Error ? e.message : "A workflow step failed. You can retry.";
      const userFacingMessage = message.includes("XELVYQ couldn't process this request with the available AI providers")
        ? "An AI provider rejected this workflow step. This does not necessarily mean your attachment is unsupported. Your completed deliverables are saved; select Continue workflow to retry this step."
        : message;
      setError(userFacingMessage);
    } finally { setBusy(false); }
  }

  function exportWorkflow() {
    if (!plan) return;
    const content = `# ${plan.title}\n\n**Goal:** ${goal}\n\n**Outcome:** ${plan.outcome}\n\n${steps.map((s, i) => `## ${i + 1}. ${s.title}\n\n**Purpose:** ${s.purpose}\n\n**Status:** ${s.status}\n\n${s.output || s.instruction}\n`).join("\n")}\n## Risks and assumptions\n\n${(plan.risks || []).map(x => "- " + x).join("\n")}`;
    const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = "xelvyq-flow-workflow.md"; a.click(); URL.revokeObjectURL(url);
  }

  const card: React.CSSProperties = { background: "rgba(255,255,255,.035)", border: "1px solid rgba(255,255,255,.1)", borderRadius: 18, padding: 22 };
  const muted: React.CSSProperties = { color: "#9aa4b7" };
  return <main style={{ minHeight: "100vh", background: "radial-gradient(ellipse at 50% -15%, #172b50 0%, #090d18 48%, #070a12 100%)", color: "#f4f6fb", padding: "24px clamp(16px,4vw,56px) 64px", fontFamily: "Arial, sans-serif" }}>
    <div style={{ maxWidth: 1120, margin: "0 auto" }}>
      <Link href="/" style={{ color: "#b7c2d8", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 34 }}><ArrowLeft size={16}/> Back to XELVYQ AI</Link>
      <div style={{ display: "flex", alignItems: "center", gap: 12, color: "#9ebaff", letterSpacing: 3, fontSize: 11, fontWeight: 800 }}><Workflow size={18}/> XELVYQ INTELLIGENCE / WORKFLOW</div>
      <h1 style={{ fontSize: "clamp(38px,7vw,68px)", lineHeight: 1.02, letterSpacing: -2.5, margin: "18px 0 12px", maxWidth: 820 }}>One goal. A whole team of AI work.</h1>
      <p style={{ ...muted, fontSize: 17, lineHeight: 1.7, maxWidth: 730, marginBottom: 32 }}>XELVYQ FLOW breaks complex goals into stages, executes each stage, carries working context forward, checks and improves the results, then delivers the completed work.</p>
      <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1.05fr) minmax(280px,.75fr)", gap: 18, alignItems: "start" }}>
        <section style={card}>
          <div style={{ fontSize: 12, letterSpacing: 2, color: "#9ebaff", fontWeight: 800, marginBottom: 14 }}>01 / DEFINE THE OUTCOME</div>
          <label htmlFor="flow-goal" style={{ display: "block", fontWeight: 700, marginBottom: 9 }}>What should XELVYQ accomplish?</label>
          <textarea id="flow-goal" maxLength={1200} value={goal} onChange={e => setGoal(e.target.value)} placeholder="Example: Research the market, position my product, create a launch strategy and prepare a 30-day content plan..." rows={5} style={{ width: "100%", resize: "vertical", boxSizing: "border-box", borderRadius: 12, border: "1px solid #34415a", background: "#0b1220", color: "white", padding: 15, font: "inherit", lineHeight: 1.6, outlineColor: "#8aaeff" }}/>
          <label htmlFor="flow-context" style={{ display: "block", fontWeight: 700, margin: "18px 0 9px" }}>Project context <span style={muted}>(optional)</span></label>
          <textarea id="flow-context" maxLength={2000} value={context} onChange={e => setContext(e.target.value)} placeholder="Audience, constraints, brand details, deadline, preferred format..." rows={3} style={{ width: "100%", resize: "vertical", boxSizing: "border-box", borderRadius: 12, border: "1px solid #34415a", background: "#0b1220", color: "white", padding: 15, font: "inherit", lineHeight: 1.6 }}/>
          <button onClick={() => void createPlan()} disabled={busy || !goal.trim()} style={{ marginTop: 16, width: "100%", border: 0, borderRadius: 12, padding: "15px 18px", color: "#07101f", background: busy ? "#7887a4" : "linear-gradient(100deg,#b8d1ff,#8caeff)", fontWeight: 800, fontSize: 15, cursor: busy ? "wait" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 9 }}>{busy ? <LoaderCircle size={17} className="animate-spin"/> : <Sparkles size={17}/>} {busy ? "Planning & executing your work…" : "Build & execute workflow"} <ArrowRight size={16}/></button>
          <div style={{ ...muted, fontSize: 12, marginTop: 12 }}>FLOW starts execution automatically after planning. Completed steps are preserved if a later step needs a retry.</div>
        </section>
        <aside style={{ ...card, background: "rgba(128,166,255,.055)" }}>
          <div style={{ fontSize: 12, letterSpacing: 2, color: "#9ebaff", fontWeight: 800, marginBottom: 14 }}>BUILT FOR COMPLEX WORK</div>
          {["Goal decomposition and planning", "Step-by-step AI execution", "Shared context between tasks", "Quality review and retry", "Progress tracking and export", "Human approval checkpoints"].map((x, i) => <div key={x} style={{ display: "flex", gap: 10, padding: "11px 0", borderBottom: i === 5 ? 0 : "1px solid rgba(255,255,255,.07)", fontSize: 14 }}><CheckCircle2 size={17} color="#9ebaff"/><span>{x}</span></div>)}
          <div style={{ marginTop: 15, ...muted, fontSize: 12, lineHeight: 1.6 }}>External actions such as sending, publishing, purchases or account changes require separate integrations and explicit approval.</div>
        </aside>
      </div>
      {!plan && <section style={{ ...card, marginTop: 18 }}>
        <div style={{ fontSize: 12, letterSpacing: 2, color: "#9ebaff", fontWeight: 800, marginBottom: 12 }}>TRY A STARTING POINT</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 9 }}>{examples.map(x => <button key={x} onClick={() => setGoal(x)} style={{ border: "1px solid #34415a", background: "#101a2b", color: "#dce6fa", borderRadius: 99, padding: "10px 13px", cursor: "pointer", textAlign: "left" }}>{x}</button>)}</div>
      </section>}
      {error && <div role="alert" style={{ ...card, marginTop: 18, borderColor: "#8b633b", color: "#ffd7a8", lineHeight: 1.6 }}>{error}</div>}
      {plan && <section style={{ ...card, marginTop: 20 }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <div><div style={{ color: "#9ebaff", letterSpacing: 2, fontSize: 11, fontWeight: 800 }}>02 / WORKFLOW BLUEPRINT</div><h2 style={{ fontSize: 25, margin: "8px 0" }}>{plan.title}</h2><p style={{ ...muted, margin: 0, lineHeight: 1.6 }}>{plan.outcome}</p></div>
          <button onClick={exportWorkflow} style={{ display: "inline-flex", alignItems: "center", gap: 8, border: "1px solid #43516b", color: "#e5edff", background: "transparent", borderRadius: 10, padding: "10px 13px", cursor: "pointer" }}><Download size={15}/> Export</button>
        </div>
        <div style={{ marginTop: 22, background: "#1a2639", height: 7, borderRadius: 99, overflow: "hidden" }}><div style={{ width: progress + "%", height: "100%", background: "linear-gradient(90deg,#7da8ff,#b7d1ff)", transition: "width .25s" }}/></div>
        <div style={{ display: "flex", justifyContent: "space-between", ...muted, fontSize: 12, margin: "8px 0 18px" }}><span>{progress}% complete</span><span>{steps.filter(s => s.status === "done").length} of {steps.length} steps complete</span></div>
        <div style={{ display: "grid", gap: 10 }}>
          {steps.map((step, i) => <article key={i} style={{ border: "1px solid " + (step.status === "running" ? "#789de8" : step.status === "error" ? "#a65d5d" : "rgba(255,255,255,.1)"), background: step.status === "running" ? "rgba(108,150,255,.09)" : "#0c1320", borderRadius: 13, padding: 16 }}>
            <div style={{ display: "flex", alignItems: "flex-start", gap: 12 }}>
              <div style={{ color: step.status === "done" ? "#8fe0b3" : step.status === "running" ? "#a9c5ff" : "#8290a8", paddingTop: 2 }}>{step.status === "done" ? <CheckCircle2 size={19}/> : step.status === "running" ? <LoaderCircle size={19} className="animate-spin"/> : <Circle size={19}/>}</div>
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}><b>{i + 1}. {step.title}</b>{step.approvalRequired && <span style={{ fontSize: 10, color: "#ffd49a", border: "1px solid #82633e", borderRadius: 99, padding: "3px 7px" }}>APPROVAL REQUIRED</span>}<span style={{ ...muted, fontSize: 11, marginLeft: "auto" }}>{step.status.toUpperCase()}</span></div><p style={{ ...muted, fontSize: 13, lineHeight: 1.5, margin: "7px 0 0" }}>{step.purpose}</p>
              {step.output && <details style={{ marginTop: 12 }}><summary style={{ color: "#b9ceff", cursor: "pointer", fontSize: 13, fontWeight: 700 }}>View deliverable</summary><pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", color: "#d7deec", font: "13px/1.7 Arial,sans-serif", marginTop: 12 }}>{step.output}</pre></details>}</div>
            </div>
          </article>)}
        </div>
        {plan.risks?.length ? <div style={{ marginTop: 16, ...muted, fontSize: 13, lineHeight: 1.6 }}><b style={{ color: "#e8edf8" }}>Risks and assumptions:</b> {plan.risks.join(" · ")}</div> : null}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 20 }}>
          {paused && active >= 0 && <button onClick={() => void runWorkflow(active)} disabled={busy} style={{ border: "1px solid #9b784d", borderRadius: 10, padding: "12px 16px", background: "#332719", color: "#ffe0b5", fontWeight: 800, cursor: "pointer" }}>Approve step & continue</button>}
          <button onClick={() => void runWorkflow()} disabled={busy || paused || completed || steps.every(s => s.status === "done")} style={{ border: 0, borderRadius: 10, padding: "12px 16px", background: "#b5ceff", color: "#081222", fontWeight: 800, cursor: "pointer", display: "inline-flex", gap: 8, alignItems: "center", opacity: busy || completed ? .5 : 1 }}>{busy ? <LoaderCircle size={16} className="animate-spin"/> : <Play size={16}/>} {busy ? "Executing workflow…" : "Continue workflow"}</button>
          <button onClick={() => { setPlan(null); setSteps([]); setError(""); setCompleted(false); }} disabled={busy} style={{ border: "1px solid #43516b", color: "#e5edff", background: "transparent", borderRadius: 10, padding: "12px 15px", cursor: "pointer", display: "inline-flex", gap: 8, alignItems: "center" }}><RefreshCw size={15}/> New workflow</button>
          {completed && <span style={{ color: "#9be3b7", display: "inline-flex", alignItems: "center", gap: 7, fontWeight: 700 }}><Check size={17}/> Workflow completed</span>}
        </div>
      </section>}
      <footer style={{ ...muted, textAlign: "center", fontSize: 11, letterSpacing: 1.5, marginTop: 30 }}>XELVYQ FLOW · THINK DEEPER. EXECUTE WITH CONTROL.</footer>
    </div>
    <style jsx global>{`@media(max-width:760px){main>div>div[style*=grid-template-columns]{grid-template-columns:1fr!important}} .animate-spin{animation:xelvyq-spin 1s linear infinite}@keyframes xelvyq-spin{to{transform:rotate(360deg)}}`}</style>
  </main>;
}
