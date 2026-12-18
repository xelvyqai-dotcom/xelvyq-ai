import { redirect } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import SirenDemo from "./siren-demo";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function FounderSirenDemoPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login?next=%2Ffounder%2Fportal%2Fsiren-demo");
  const allowed = (process.env.XELVYQ_ADMIN_EMAILS || "").split(",").map((v) => v.trim().toLowerCase()).filter(Boolean);
  if (!user.email_confirmed_at || !allowed.includes((user.email || "").trim().toLowerCase())) {
    return <main style={{ minHeight: "100vh", background: "#080910", color: "white", display: "grid", placeItems: "center", padding: 24 }}><section><h1>Founder access required</h1><p>This siren demo is restricted to the verified founder account.</p><a href="/founder/portal">Return to Founder Portal</a></section></main>;
  }
  return <SirenDemo />;
}
