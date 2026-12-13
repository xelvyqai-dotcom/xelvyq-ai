import { NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) throw new Error("Identity card service is not configured.");
    const admin = createAdminClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
    const { data } = await admin.auth.admin.getUserById(user.id);
    return NextResponse.json({ status: data.user?.app_metadata?.public_identity_card_status === "active" ? "active" : "revoked" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not read identity card status." }, { status: 500 });
  }
}
