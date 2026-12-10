import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).origin !== request.nextUrl.origin) {
    return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!keyId || !keySecret || !url || !serviceKey) {
    return NextResponse.json({ error: "Billing is not configured." }, { status: 503 });
  }

  const auth = await createClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  let body: { immediate?: boolean };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request." }, { status: 400 }); }

  const admin = createAdminClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: row } = await admin.from("subscriptions")
    .select("provider_subscription_id,status")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!row?.provider_subscription_id || !["created", "authenticated", "active", "pending", "halted"].includes(row.status)) {
    return NextResponse.json({ error: "There is no cancellable subscription on this account." }, { status: 409 });
  }

  const cancelAtCycleEnd = body.immediate === true ? false : true;
  const response = await fetch(`https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(row.provider_subscription_id)}/cancel`, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ cancel_at_cycle_end: cancelAtCycleEnd }),
    cache: "no-store",
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    return NextResponse.json({ error: "Razorpay could not cancel the subscription. Please try again." }, { status: 502 });
  }

  const { error } = await admin.from("subscriptions").update({
    status: result.status || (cancelAtCycleEnd ? row.status : "cancelled"),
    cancel_at_period_end: cancelAtCycleEnd,
    updated_at: new Date().toISOString(),
  }).eq("provider_subscription_id", row.provider_subscription_id).eq("user_id", user.id);

  if (error) return NextResponse.json({ error: "Cancellation was sent to Razorpay, but account status could not be updated. Please contact support." }, { status: 500 });
  return NextResponse.json({ cancelled: !cancelAtCycleEnd, cancelAtPeriodEnd: cancelAtCycleEnd });
}
