import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !(process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)) {
    return NextResponse.json({ configured: false, error: "Accounts are not configured yet." }, { status: 503 });
  }

  const supabase = await createClient();
  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    return NextResponse.json({ configured: true, authenticated: false }, {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  }

  const { data: subscription, error } = await supabase
    .from("subscriptions")
    .select("plan,status,billing_period,current_period_end,cancel_at_period_end")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ configured: true, authenticated: true, error: "Account billing data is not ready." }, {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }

  return NextResponse.json({
    configured: true,
    authenticated: true,
    user: { id: user.id, email: user.email },
    subscription: subscription ?? { plan: "free", status: "inactive" },
  }, { headers: { "Cache-Control": "no-store" } });
}
