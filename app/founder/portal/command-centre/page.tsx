import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

const modules = [
  { number: "01", title: "XELVYQ ORVANTA", description: "Management structure, departmental workspaces, assignments and founder approvals.", href: "/founder/portal/orvanta", status: "Existing module" },
  { number: "02", title: "Executive Conference Room", description: "Schedule leadership discussions, set agendas and record decisions.", href: "/founder/portal/orvanta#orvanta-conference-room", status: "Inside ORVANTA" },
  { number: "03", title: "Strategic Intelligence", description: "Research briefs for markets, competitors, customers and product opportunities.", href: "/founder/portal/strategic-intelligence", status: "Built · browser-saved" },
  { number: "04", title: "Financial Command", description: "Revenue, expenses, subscriptions, cash planning and financial controls.", href: "/founder/portal/command-centre#roadmap", status: "Planned next" },
  { number: "05", title: "Mission Control", description: "Company objectives, milestones, project delivery and blockers.", href: "/founder/portal/command-centre#roadmap", status: "Planned next" },
  { number: "06", title: "Founder Decision Vault", description: "A searchable record of proposals, approvals, rationale and follow-up actions.", href: "/founder/portal/command-centre#roadmap", status: "Planned next" },
  { number: "07", title: "Security & Governance", description: "Access reviews, security evidence, audit history and governance controls.", href: "/founder/portal/command-centre#roadmap", status: "Planned next" },
  { number: "08", title: "Founder Knowledge Vault", description: "Company policies, plans, contracts and approved reference documents.", href: "/founder/portal/command-centre#roadmap", status: "Planned next" },
];

export default async function FounderCommandCentrePage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login?next=%2Ffounder%2Fportal%2Fcommand-centre");

  const allowedEmails = (process.env.XELVYQ_ADMIN_EMAILS || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  const email = user.email?.trim().toLowerCase() || "";
  if (!user.email_confirmed_at || !allowedEmails.includes(email)) redirect("/founder/portal");

  return (
    <main style={{ minHeight: "100vh", background: "#080910", color: "#f7f7fb", padding: "clamp(22px,5vw,60px)", fontFamily: "Arial,sans-serif" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <Link href="/founder/portal" style={{ color: "#bba4ff", textDecoration: "none", fontSize: 13 }}>← Founder Portal</Link>
        <header style={{ margin: "30px 0" }}>
          <p style={{ color: "#bba4ff", letterSpacing: ".18em", fontSize: 11, fontWeight: 800 }}>PRIVATE FOUNDER OPERATIONS</p>
          <h1 style={{ fontSize: "clamp(34px,6vw,58px)", margin: "8px 0" }}>Founder <span style={{ color: "#bba4ff" }}>Command Centre</span></h1>
          <p style={{ color: "#a7a8ba", lineHeight: 1.7, maxWidth: 720 }}>One entry point for company oversight. Open the existing management workspace, coordinate leadership meetings and follow the staged buildout of the remaining founder systems.</p>
        </header>

        <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12, marginBottom: 28 }}>
          <div style={{ border: "1px solid #39304f", background: "#151222", borderRadius: 14, padding: 18 }}>
            <p style={{ color: "#aaa7bb", fontSize: 12, margin: 0 }}>Founder access</p><strong style={{ display: "block", fontSize: 19, marginTop: 8 }}>Verified session</strong><span style={{ color: "#85869a", fontSize: 11 }}>Server-checked account</span>
          </div>
          <div style={{ border: "1px solid #292a3a", background: "#11121d", borderRadius: 14, padding: 18 }}>
            <p style={{ color: "#aaa7bb", fontSize: 12, margin: 0 }}>Connected workspace</p><strong style={{ display: "block", fontSize: 19, marginTop: 8 }}>ORVANTA</strong><span style={{ color: "#85869a", fontSize: 11 }}>Existing management module</span>
          </div>
          <div style={{ border: "1px solid #292a3a", background: "#11121d", borderRadius: 14, padding: 18 }}>
            <p style={{ color: "#aaa7bb", fontSize: 12, margin: 0 }}>Build approach</p><strong style={{ display: "block", fontSize: 19, marginTop: 8 }}>One system at a time</strong><span style={{ color: "#85869a", fontSize: 11 }}>No invented live metrics</span>
          </div>
        </section>

        <section style={{ marginBottom: 30 }}>
          <div style={{ display: "flex", alignItems: "end", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
            <div><p style={{ color: "#bba4ff", fontSize: 10, letterSpacing: 2, fontWeight: 800 }}>COMPANY SYSTEMS</p><h2 style={{ fontSize: 23, margin: "5px 0" }}>Founder workspace directory</h2></div>
            <Link href="/founder/portal/orvanta" style={{ padding: "10px 14px", borderRadius: 9, background: "#bba4ff", color: "#160f27", textDecoration: "none", fontWeight: 800, fontSize: 12 }}>Open ORVANTA →</Link>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(245px,1fr))", gap: 12 }}>
            {modules.map((item) => (
              <Link key={item.number} href={item.href} style={{ display: "block", padding: 18, borderRadius: 14, border: "1px solid #2d2d40", background: "#11121d", color: "#f7f7fb", textDecoration: "none" }}>
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10, alignItems: "center" }}><span style={{ color: "#bba4ff", fontSize: 11, fontWeight: 800 }}>{item.number}</span><span style={{ color: item.status === "Existing module" || item.status === "Inside ORVANTA" || item.status.startsWith("Built") ? "#8bd6b0" : "#aaa7bb", fontSize: 10 }}>{item.status}</span></div>
                <h3 style={{ fontSize: 17, margin: "13px 0 7px" }}>{item.title}</h3>
                <p style={{ color: "#a7a8ba", fontSize: 12, lineHeight: 1.65, margin: 0 }}>{item.description}</p>
              </Link>
            ))}
          </div>
        </section>

        <section id="roadmap" style={{ border: "1px solid #39304f", background: "linear-gradient(120deg,#1b1730,#11121d)", borderRadius: 16, padding: 20 }}>
          <p style={{ color: "#bba4ff", fontSize: 10, letterSpacing: 2, fontWeight: 800 }}>INTEGRATION ROADMAP</p>
          <h2 style={{ margin: "7px 0", fontSize: 21 }}>Build in safe, connected stages</h2>
          <ol style={{ color: "#c5c5d4", lineHeight: 1.9, paddingLeft: 20, fontSize: 13 }}>
            <li>Founder Command Centre and unified navigation.</li>
            <li>Shared company records for objectives, decisions and tasks.</li>
            <li>Strategic Intelligence with cited research and review history.</li>
            <li>Financial Command connected only to verified financial data.</li>
            <li>Mission Control linked to departmental tasks and milestones.</li>
            <li>Security, governance and document vault with role-based access.</li>
          </ol>
          <p style={{ color: "#85869a", fontSize: 11, lineHeight: 1.6, marginBottom: 0 }}>Planned modules are labelled clearly and are not presented as operational until their data storage, permissions and workflows are implemented and tested. The current ORVANTA conference records remain browser-local; shared multi-device persistence is a separate integration step.</p>
        </section>
      </div>
    </main>
  );
}
