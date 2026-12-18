import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { createClient } from "../../../lib/supabase/server";
import FounderVipCard from "./founder-vip-card";
import FounderSecurityAlert from "./security-alert";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function dateLabel(value?: string | null) {
  if (!value) return "Never";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Unknown" : date.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
}

export default async function FounderPortalPage() {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/login?next=%2F");

  const allowedEmails = (process.env.XELVYQ_ADMIN_EMAILS || "")
    .split(",").map((email) => email.trim().toLowerCase()).filter(Boolean);
  const verified = Boolean(user.email_confirmed_at);
  const normalizedEmail = user.email?.trim().toLowerCase() || "";
  const isFounder = verified && allowedEmails.includes(normalizedEmail);
  if (!isFounder) {
    return (
      <main style={{ minHeight: "100vh", background: "#080910", color: "#f7f7fb", display: "grid", placeItems: "center", padding: 24 }}>
        <section style={{ maxWidth: 520, border: "1px solid #303044", borderRadius: 20, padding: 32, background: "#11121d" }}>
          <p style={{ color: "#a9a8ff", letterSpacing: ".16em", fontSize: 11, fontWeight: 700 }}>XELVYQ SECURITY</p>
          <h1 style={{ fontSize: 30 }}>Access restricted</h1>
          <p style={{ color: "#c8c8d5", lineHeight: 1.7 }}>This private portal is available only to the verified, authorized founder account. Customer conversations are not available in this portal.</p>
          <a href="/login" style={{ color: "#b7b4ff" }}>Sign in with the authorized account</a>
        </section>
      </main>
    );
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const analyticsUnavailable = !url || !serviceKey;
  let users: any[] = [];
  let error: any = null;
  if (!analyticsUnavailable) {
    const admin = createSupabaseAdmin(url!, serviceKey!, { auth: { autoRefreshToken: false, persistSession: false } });
    const result = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
    error = result.error;
    users = (result.data?.users || []).slice().sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
  }
  const now = Date.now();
  const active30d = users.filter((item) => item.last_sign_in_at && now - new Date(item.last_sign_in_at).getTime() >= 0 && now - new Date(item.last_sign_in_at).getTime() <= 30 * 24 * 60 * 60 * 1000).length;
  const new30d = users.filter((item) => item.created_at && now - new Date(item.created_at).getTime() >= 0 && now - new Date(item.created_at).getTime() <= 30 * 24 * 60 * 60 * 1000).length;

  const cardStyle = { background: "#11121d", border: "1px solid #292a3a", borderRadius: 16, padding: 20 } as const;
  return (
    <main style={{ minHeight: "100vh", background: "#080910", color: "#f7f7fb", padding: "clamp(24px,5vw,64px)", fontFamily: "Arial,sans-serif" }}>
      <div style={{ maxWidth: 1120, margin: "0 auto" }}>
        <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 16, flexWrap: "wrap", marginBottom: 42 }}>
          <div><p style={{ color: "#aaa7ff", letterSpacing: ".18em", fontSize: 11, fontWeight: 700 }}>PRIVATE FOUNDER ACCESS</p><h1 style={{ fontSize: "clamp(32px,5vw,48px)", margin: "8px 0" }}>XELVYQ <span style={{ color: "#aaa7ff" }}>Control</span></h1><p style={{ color: "#a7a8ba", margin: 0 }}>Customer operations · Founder only</p></div>
          <div style={{ border: "1px solid #39394d", borderRadius: 999, padding: "9px 14px", color: "#c6c5d8", fontSize: 12 }}> <span style={{ color: "#78d6ad" }}>●</span> Verified founder session</div>
        </header>

        <FounderVipCard name="Mohammed Rehan" destination="https://xelvyqai.live/founder/portal" />
        <FounderSecurityAlert />

        <section style={{ border: "1px solid #51427b", background: "linear-gradient(120deg,#211a36,#11121d)", borderRadius: 18, padding: 22, marginBottom: 24 }}>
          <p style={{ color: "#aaa7ff", letterSpacing: ".16em", fontSize: 11, fontWeight: 700, marginTop: 0 }}>FOUNDER COMMAND CENTRE</p>
          <h2 style={{ fontSize: 25, margin: "8px 0" }}>Your company, one control point.</h2>
          <p style={{ color: "#c5c5d4", lineHeight: 1.7 }}>Open the unified founder workspace for ORVANTA, executive conferences and the staged company operating systems.</p>
          <a href="/founder/portal/command-centre" style={{ display: "inline-block", marginTop: 8, padding: "12px 18px", borderRadius: 10, background: "#bba4ff", color: "#140d26", fontWeight: 800, textDecoration: "none" }}>Open Founder Command Centre →</a>
        </section>

        <section style={{ border: "1px solid #51427b", background: "linear-gradient(120deg,#211a36,#11121d)", borderRadius: 18, padding: 24, marginBottom: 24 }}>
          <p style={{ color: "#aaa7ff", letterSpacing: ".16em", fontSize: 11, fontWeight: 700, marginTop: 0 }}>FOUNDER OPERATIONS</p>
          <h2 style={{ fontSize: 26, margin: "8px 0" }}>ORVANTA · Company Management</h2>
          <p style={{ color: "#c5c5d4", lineHeight: 1.7 }}>Your private management centre: company structure, AI department leads, task assignments, founder approvals and specialist reports. This area is separate from the public XELVYQ AI chat workspace.</p>
          <a href="/founder/portal/orvanta" style={{ display: "inline-block", marginTop: 8, padding: "12px 18px", borderRadius: 10, background: "#bba4ff", color: "#140d26", fontWeight: 800, textDecoration: "none" }}>Open ORVANTA Management →</a>
        </section>


        <section style={{ border: "1px solid #71313c", background: "linear-gradient(120deg,#32151e,#11121d)", borderRadius: 18, padding: 22, marginBottom: 24 }}>
          <p style={{ color: "#ff9b9b", letterSpacing: ".16em", fontSize: 11, fontWeight: 700, marginTop: 0 }}>SECURITY OPERATIONS · LIVE EVENT MONITOR</p>
          <h2 style={{ fontSize: 25, margin: "8px 0" }}>XELVYQ Security Monitor</h2>
          <p style={{ color: "#c5c5d4", lineHeight: 1.7 }}>Review platform security events collected from connected infrastructure sources, with severity classification and founder-side browser alerts.</p>
          <a href="/founder/portal/security" style={{ display: "inline-block", marginTop: 8, padding: "12px 18px", borderRadius: 10, background: "#d52e3e", color: "#fff", fontWeight: 800, textDecoration: "none" }}>Open Live Security Monitor →</a>
        </section>

        <section style={{ border: "1px solid #3c3a60", background: "linear-gradient(120deg,#17172b,#11121d)", borderRadius: 18, padding: 22, marginBottom: 24 }}>
          <h2 style={{ marginTop: 0 }}>Privacy boundary is active</h2>
          <p style={{ color: "#c5c5d4", lineHeight: 1.7, marginBottom: 0 }}>This dashboard reads account registration and sign-in metadata only. It does not query or display chat messages, prompts, uploaded files, voice content, or conversation history. Customer conversations remain in the separate customer conversation system.</p>
        </section>

        {analyticsUnavailable ? <section style={{ ...cardStyle, color: "#f0c27d", marginBottom: 20 }}><strong>Customer analytics need one server-side setup step.</strong><p style={{ color: "#c5c5d4", lineHeight: 1.6, marginBottom: 0 }}>The private Founder Portal and its management links remain available. Account totals and customer lists will appear after the production Supabase service-role key is configured securely in Vercel.</p></section> : error ? <section style={{ ...cardStyle, color: "#ffb6b6" }}>Could not load account metadata. Check the Supabase server configuration.</section> : <>
          <section style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 14, marginBottom: 30 }}>
            <div style={cardStyle}><p style={{ color: "#a7a8ba", marginTop: 0 }}>Accounts loaded</p><strong style={{ fontSize: 36 }}>{users.length}</strong><p style={{ color: "#85869a", fontSize: 12, marginBottom: 0 }}>Latest page, maximum 1,000 records</p></div>
            <div style={cardStyle}><p style={{ color: "#a7a8ba", marginTop: 0 }}>Signed in within 30 days</p><strong style={{ fontSize: 36 }}>{active30d}</strong><p style={{ color: "#85869a", fontSize: 12, marginBottom: 0 }}>Based on last sign-in metadata</p></div>
            <div style={cardStyle}><p style={{ color: "#a7a8ba", marginTop: 0 }}>Joined within 30 days</p><strong style={{ fontSize: 36 }}>{new30d}</strong><p style={{ color: "#85869a", fontSize: 12, marginBottom: 0 }}>Based on account creation date</p></div>
          </section>
          <section style={cardStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}><h2 style={{ marginTop: 0 }}>Recent customer accounts</h2><span style={{ color: "#8e8fa4", fontSize: 12 }}>Metadata only · newest first</span></div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
                <thead><tr style={{ color: "#9697aa" }}>{["Customer","Joined","Last sign-in","Email verified"].map((label) => <th key={label} style={{ padding: "12px 10px", borderBottom: "1px solid #303044" }}>{label}</th>)}</tr></thead>
                <tbody>{users.slice(0, 100).map((item) => <tr key={item.id}>
                  <td style={{ padding: "13px 10px", borderBottom: "1px solid #252638" }}><strong>{String(item.user_metadata?.display_name || item.user_metadata?.full_name || "Customer").slice(0, 60)}</strong><div style={{ color: "#a7a8ba", marginTop: 4 }}>{item.email || "No email"}</div></td>
                  <td style={{ padding: "13px 10px", borderBottom: "1px solid #252638", color: "#c5c5d4" }}>{dateLabel(item.created_at)}</td>
                  <td style={{ padding: "13px 10px", borderBottom: "1px solid #252638", color: "#c5c5d4" }}>{dateLabel(item.last_sign_in_at)}</td>
                  <td style={{ padding: "13px 10px", borderBottom: "1px solid #252638", color: "#c5c5d4" }}>{item.email_confirmed_at ? "Yes" : "No"}</td>
                </tr>)}</tbody>
              </table>
            </div>
          </section>
        </>}
        <footer style={{ color: "#77798e", fontSize: 12, lineHeight: 1.7, marginTop: 22 }}>Private founder portal. Do not share this address. Analytics are limited to account-level metadata and do not include customer conversation content.</footer>
      </div>
    </main>
  );
}
