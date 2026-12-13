import { NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";

export async function POST() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
    const { error } = await supabase.auth.signOut({ scope: "others" });
    if (error) return NextResponse.json({ error: "Could not revoke other sessions. Please try again." }, { status: 400 });
    return NextResponse.json({ ok: true, message: "Other active sessions have been signed out. This session remains active." }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "Session security is temporarily unavailable." }, { status: 500 });
  }
}
