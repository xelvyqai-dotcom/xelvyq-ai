import { redirect } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import FinancialCommandWorkspace from "./workspace";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function FinancialCommandPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login?next=%2Ffounder%2Fportal%2Ffinancial-command");
  const allowedEmails = (process.env.XELVYQ_ADMIN_EMAILS || "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (!user.email_confirmed_at || !allowedEmails.includes(user.email?.trim().toLowerCase() || "")) redirect("/founder/portal");
  return <FinancialCommandWorkspace />;
}
