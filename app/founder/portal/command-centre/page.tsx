import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { createClient } from "../../../../lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const modules = [
  { number: "01", title: "XELVYQ ORVANTA", description: "Company structure, department workspaces, assignments and founder approvals.", href: "/founder/portal/orvanta", status: "Management workspace", tone: "ready" },
  { number: "02", title: "Executive Conference Room", description: "Leadership agendas, meeting notes and recorded decisions.", href: "/founder/portal/orvanta#orvanta-conference-room", status: "Inside ORVANTA", tone: "ready" },
  { number: "03", title: "Strategic Intelligence", description: "Market research, competitor briefs and product opportunities.", href: "/founder/portal/strategic-intelligence", status: "Workspace", tone: "ready" },
  { number: "04", title: "Financial Command", description: "Revenue and expense records, cash planning and financial controls.", href: "/founder/portal/financial-command", status: "Manual records", tone: "neutral" },
  { number: "05", title: "Mission Control", description: "Objectives, milestones, delivery tracking and blockers.", href: "/founder/portal/mission-control", status: "Workspace", tone: "ready" },
  { number: "06", title: "Founder Decision Vault", description: "Proposals, approvals, rationale and follow-up ownership.", href: "/founder/portal/decision-vault", status: "Workspace", tone: "ready" },
  { number: "07", title: "Security & Governance", description: "Control reviews, incident register and governance checks.", href: "/founder/portal/security-governance", status: "Workspace", tone: "ready" },
  { number: "08", title: "Founder Knowledge Vault", description: "Policies, plans and approved company reference documents.", href: "/founder/portal/knowledge-vault", status: "Database setup required", tone: "pending" },
];


function Metric({ label, value, note }: { label: string; value: string; note: string }) {
  return <div style={{ border: "1px solid #292a3d", background: "linear-gradient(145deg,#151522,#10111a)", borderRadius: 15, padding: 18, minWidth: 0 }}>
    <p style={{ color: "#a6a6ba", fontSize: 12, margin: 0 }}>{label}</p>
    <strong style={{ display: "block", fontSize: 32, letterSpacing: "-.04em", marginTop: 10 }}>{value}</strong>
    <p style={{ color: "#77798f", fontSize: 11, margin: "6px 0 0" }}>{note}</p>
  </div>;
}

export default async function FounderCommandCentrePage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login?next=%2Ffounder%2Fportal%2Fcommand-centre");

  const allowedEmails = (process.env.XELVYQ_ADMIN_EMAILS || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  const email = user.email?.trim().toLowerCase() || "";
  if (!user.email_confirmed_at || !allowedEmails.includes(email)) redirect("/founder/portal");

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  let accountCount: string = "—";
  let activeCount: string = "—";
  let newCount: string = "—";
  let accountNote = serviceKey ? "Server account metrics unavailable" : "Add the server-side Supabase key to enable account totals";
  let workspaceCount: string = "Not connected";
  let workspaceNote = "Shared workspace table is not reachable for this signed-in founder";
  let storageReady = false;

  if (url && serviceKey) {
    const admin = createSupabaseAdmin(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data, error: usersError } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (!usersError && data?.users) {
      const users = data.users;
      const now = Date.now();
      const within30Days = (value?: string) => {
        if (!value) return false;
        const age = now - new Date(value).getTime();
        return age >= 0 && age <= 30 * 24 * 60 * 60 * 1000;
      };
      accountCount = String(users.length);
      activeCount = String(users.filter((item) => within30Days(item.last_sign_in_at || undefined)).length);
      newCount = String(users.filter((item) => within30Days(item.created_at)).length);
      accountNote = "First page · up to 1,000 accounts";
    }
  }

  // Check workspace persistence with the signed-in founder session and owner-scoped RLS.
  const { count: recordsCount, error: recordsError } = await supabase
    .from("founder_workspace_records")
    .select("record_id", { count: "exact", head: true });
  if (!recordsError && typeof recordsCount === "number") {
    storageReady = true;
    workspaceCount = String(recordsCount);
    workspaceNote = "Owner-scoped cloud table reachable through your signed-in session";
  } else if (recordsError) {
    workspaceNote = recordsError.message.includes("founder_workspace_records") || recordsError.code === "42P01"
      ? "Shared workspace migration/table is not installed"
      : "Cloud table check failed; review Supabase session and RLS";
  }

  const greetingName = String(user.user_metadata?.display_name || user.user_metadata?.full_name || "Founder").slice(0, 48);
  const today = new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", timeZone: "Asia/Kolkata" });
  const cardLink: React.CSSProperties = { display: "block", padding: 18, borderRadius: 14, border: "1px solid #2d2d40", background: "#11121d", color: "#f7f7fb", textDecoration: "none", transition: "border-color .2s ease" };

  return (
    <main style={{ minHeight: "100vh", background: "#080910", color: "#f7f7fb", padding: "clamp(18px,4vw,54px)", fontFamily: "Arial,sans-serif" }}>
      <div style={{ maxWidth: 1180, margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <Link href="/founder/portal" style={{ color: "#bba4ff", textDecoration: "none", fontSize: 13 }}>← Founder Portal</Link>
          <span style={{ color: "#85869a", fontSize: 11 }}>{today} · PRIVATE WORKSPACE</span>
        </div>

        <header style={{ margin: "30px 0 24px" }}>
          <p style={{ color: "#bba4ff", letterSpacing: ".2em", fontSize: 10, fontWeight: 800, marginBottom: 10 }}>XELVYQ AI · FOUNDER OPERATIONS</p>
          <h1 style={{ fontSize: "clamp(34px,6vw,58px)", letterSpacing: "-.045em", margin: "0 0 10px" }}>Good to see you, <span style={{ color: "#bba4ff" }}>{greetingName}</span>.</h1>
          <p style={{ color: "#a7a8ba", lineHeight: 1.7, maxWidth: 760, margin: 0 }}>Your executive overview: customer account signals, workspace readiness and direct access to the systems that run the company.</p>
        </header>

        <section style={{ border: "1px solid #51427b", background: "radial-gradient(ellipse at 90% 0%,#30234f 0%,#171426 45%,#11121d 100%)", borderRadius: 18, padding: "clamp(18px,3vw,28px)", marginBottom: 18 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 16, flexWrap: "wrap" }}>
            <div style={{ maxWidth: 700 }}>
              <p style={{ color: "#c3b1ff", fontSize: 10, letterSpacing: 2, fontWeight: 800, margin: "0 0 9px" }}>FOUNDER'S DESK</p>
              <h2 style={{ fontSize: 24, margin: "0 0 8px" }}>One place to see what needs attention.</h2>
              <p style={{ color: "#c5c5d4", fontSize: 13, lineHeight: 1.7, margin: 0 }}>Start with the operating workspace, review company decisions, and keep the next milestone visible. ORVANTA remains inside your private Founder Portal.</p>
            </div>
            <Link href="/founder/portal/orvanta" style={{ padding: "12px 16px", borderRadius: 10, background: "#c4adff", color: "#160f27", textDecoration: "none", fontWeight: 800, fontSize: 12, whiteSpace: "nowrap" }}>Open ORVANTA →</Link>
          </div>
        </section>

        <section aria-label="Company metrics" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12, marginBottom: 24 }}>
          <Metric label="Customer accounts" value={accountCount} note={accountNote} />
          <Metric label="Signed in · last 30 days" value={activeCount} note="Based on Supabase sign-in metadata" />
          <Metric label="New accounts · last 30 days" value={newCount} note="Based on account creation dates" />
          <Metric label="Founder workspace records" value={workspaceCount} note={workspaceNote} />
        </section>

        <section style={{ border: "1px solid #292a3d", background: "#10111a", borderRadius: 15, padding: 18, marginBottom: 26 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <div><p style={{ color: "#bba4ff", fontSize: 10, letterSpacing: 2, fontWeight: 800, margin: "0 0 5px" }}>SYSTEM READINESS</p><h2 style={{ fontSize: 18, margin: 0 }}>Founder data connection</h2></div>
            <span style={{ color: storageReady ? "#8bd6b0" : "#f0c27d", fontSize: 11, fontWeight: 700 }}>{storageReady ? "● CLOUD TABLE REACHABLE" : "● ACTION REQUIRED"}</span>
          </div>
          <p style={{ color: "#a7a8ba", fontSize: 12, lineHeight: 1.7, marginBottom: 0 }}>{storageReady ? "The shared workspace table is reachable by the server. Next, test creating, editing, deleting and reloading one record in each connected module." : "One database setup action is still required from the project owner. The application code is prepared, but cloud sync cannot activate until this SQL migration is run in your Supabase project."}</p>
          {!storageReady && <div style={{ marginTop: 14, padding: 15, borderRadius: 12, background: "#0b0c15", border: "1px solid #39304f" }}>
            <p style={{ color: "#f1eaff", fontSize: 12, fontWeight: 800, margin: "0 0 9px" }}>YOUR REQUIRED ACTION · ABOUT 2 MINUTES</p>
            <ol style={{ color: "#c5c5d4", fontSize: 12, lineHeight: 1.85, paddingLeft: 19, margin: 0 }}>
              <li>Open your Supabase dashboard and select the project used by XELVYQ AI.</li>
              <li>Open <strong>SQL Editor</strong>, then choose <strong>New query</strong>.</li>
              <li>Open the migration below, copy the complete SQL, and paste it into the query.</li>
              <li>Press <strong>Run</strong>. Wait for the successful completion message.</li>
              <li>Return to this Founder Command Centre and refresh the page. The status should change to <strong>CLOUD TABLE REACHABLE</strong>.</li>
            </ol>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 13 }}>
              <Link href="https://supabase.com/dashboard" target="_blank" style={{ color: "#160f27", background: "#c4adff", borderRadius: 9, padding: "10px 12px", textDecoration: "none", fontWeight: 800, fontSize: 11 }}>Open Supabase Dashboard ↗</Link>
              <Link href="https://github.com/xelvyqai-dotcom/xelvyq-ai/blob/main/supabase/migrations/20261217130000_founder_shared_workspace.sql" target="_blank" style={{ color: "#ded5f8", border: "1px solid #514b68", borderRadius: 9, padding: "10px 12px", textDecoration: "none", fontWeight: 700, fontSize: 11 }}>Open exact SQL migration ↗</Link>
            </div>
            <p style={{ color: "#8e8fa3", fontSize: 11, lineHeight: 1.6, margin: "11px 0 0" }}>This migration creates the shared founder records table and owner-only row-level security policies. It does not require sharing a password or service-role key with anyone.</p>
          </div>}
        </section>

        <section style={{ marginBottom: 28 }}>
          <div style={{ display: "flex", alignItems: "end", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
            <div><p style={{ color: "#bba4ff", fontSize: 10, letterSpacing: 2, fontWeight: 800, margin: "0 0 5px" }}>COMPANY SYSTEMS</p><h2 style={{ fontSize: 23, margin: 0 }}>Your operating workspaces</h2></div>
            <Link href="/founder/portal" style={{ color: "#bba4ff", fontSize: 12, textDecoration: "none" }}>Portal home ↗</Link>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(235px,1fr))", gap: 12 }}>
            {modules.map((item) => (
              <Link key={item.number} href={item.href} style={cardLink}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}><span style={{ color: "#bba4ff", fontSize: 11, fontWeight: 800 }}>{item.number}</span><span style={{ color: item.tone === "ready" ? "#8bd6b0" : item.tone === "pending" ? "#f0c27d" : "#aaa7bb", fontSize: 10 }}>{item.status}</span></div>
                <h3 style={{ fontSize: 16, margin: "13px 0 7px" }}>{item.title}</h3>
                <p style={{ color: "#a7a8ba", fontSize: 12, lineHeight: 1.65, margin: 0 }}>{item.description}</p>
                <p style={{ color: "#c4adff", fontSize: 11, fontWeight: 700, margin: "14px 0 0" }}>Open workspace →</p>
              </Link>
            ))}
          </div>
        </section>

        <section style={{ border: "1px solid #39304f", background: "linear-gradient(120deg,#1b1730,#11121d)", borderRadius: 16, padding: 20, marginBottom: 20 }}>
          <p style={{ color: "#bba4ff", fontSize: 10, letterSpacing: 2, fontWeight: 800, margin: "0 0 6px" }}>TODAY'S FOUNDER FOCUS</p>
          <h2 style={{ margin: "0 0 12px", fontSize: 21 }}>Three practical priorities</h2>
          <ol style={{ color: "#c5c5d4", lineHeight: 1.9, paddingLeft: 20, fontSize: 13, margin: 0 }}>
            <li>Complete the Supabase shared-workspace migration and verify cloud saves.</li>
            <li>Review product reliability and the highest-impact customer experience issues.</li>
            <li>Set the next measurable customer-growth milestone in Mission Control.</li>
          </ol>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16 }}>
            <Link href="/founder/portal/mission-control" style={{ color: "#160f27", background: "#c4adff", borderRadius: 9, padding: "10px 13px", textDecoration: "none", fontWeight: 800, fontSize: 11 }}>Review milestones</Link>
            <Link href="/founder/portal/decision-vault" style={{ color: "#d8d2ec", border: "1px solid #514b68", borderRadius: 9, padding: "10px 13px", textDecoration: "none", fontWeight: 700, fontSize: 11 }}>Open decision vault</Link>
          </div>
        </section>

        <footer style={{ color: "#77798e", fontSize: 11, lineHeight: 1.7 }}>Private founder workspace · Account metrics are sourced from Supabase Auth metadata. Revenue, product usage and customer retention are not shown until connected to verified event and billing data. No customer messages or conversation content are accessed here.</footer>
      </div>
    </main>
  );
}
