import { redirect } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import SecurityGovernanceWorkspace from "./workspace";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function FounderSecurityGovernancePage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login?next=%2Ffounder%2Fportal%2Fsecurity-governance");

  const allowedEmails = (process.env.XELVYQ_ADMIN_EMAILS || "")
    .split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
  const email = user.email?.trim().toLowerCase() || "";
  if (!user.email_confirmed_at || !allowedEmails.includes(email)) redirect("/founder/portal");

  return <SecurityGovernanceWorkspace />;
}
