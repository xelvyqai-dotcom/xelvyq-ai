import { redirect } from "next/navigation";
import { createClient } from "../../../../lib/supabase/server";
import OrvantaWorkspace from "./orvanta-workspace";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function FounderOrvantaPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login?next=%2Ffounder%2Fportal%2Forvanta");
  const allowedEmails = (process.env.XELVYQ_ADMIN_EMAILS || "").split(",").map(x => x.trim().toLowerCase()).filter(Boolean);
  const email = user.email?.trim().toLowerCase() || "";
  if (!user.email_confirmed_at || !allowedEmails.includes(email)) redirect("/founder/portal");
  return <OrvantaWorkspace />;
}
