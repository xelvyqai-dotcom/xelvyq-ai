import { redirect } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import SecurityMonitor from "./security-monitor";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function FounderSecurityPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/founder/sign-in");
  const allowed = (process.env.XELVYQ_ADMIN_EMAILS || "").split(",").map(v => v.trim().toLowerCase()).filter(Boolean);
  if (!user.email_confirmed_at || !allowed.includes((user.email || "").trim().toLowerCase())) redirect("/founder/sign-in");
  return <SecurityMonitor />;
}
