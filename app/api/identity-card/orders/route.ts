import { NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Sign in to view your physical card orders." }, { status: 401 });
    const orders = Array.isArray(user.app_metadata?.xelvyqai_card_orders) ? user.app_metadata.xelvyqai_card_orders : [];
    return NextResponse.json({ ok: true, orders }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Could not load your physical card orders." }, { status: 500 });
  }
}
