import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).origin !== request.nextUrl.origin) return NextResponse.json({ error: "Request origin is not allowed." }, { status: 403 });

  const secret = process.env.RAZORPAY_KEY_SECRET;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || !url || !serviceKey) return NextResponse.json({ error: "Billing verification is not configured." }, { status: 503 });

  const auth = await createClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  let body: { razorpay_payment_id?: string; razorpay_subscription_id?: string; razorpay_signature?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid verification request." }, { status: 400 }); }
  const { razorpay_payment_id: paymentId, razorpay_subscription_id: subscriptionId, razorpay_signature: signature } = body;
  if (!paymentId || !subscriptionId || !signature || !/^[a-f0-9]{64}$/i.test(signature)) {
    return NextResponse.json({ error: "Incomplete payment verification details." }, { status: 400 });
  }

  const admin = createAdminClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: row } = await admin.from("subscriptions").select("user_id,plan,trial_ends_at").eq("provider_subscription_id", subscriptionId).maybeSingle();
  if (!row || row.user_id !== user.id) return NextResponse.json({ error: "Subscription does not belong to this account." }, { status: 403 });

  const expected = createHmac("sha256", secret).update(`${paymentId}|${subscriptionId}`).digest();
  const supplied = Buffer.from(signature, "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return NextResponse.json({ error: "Payment signature could not be verified." }, { status: 400 });
  }

  const keyId = process.env.RAZORPAY_KEY_ID;
  if (!keyId) return NextResponse.json({ error: "Razorpay is not configured." }, { status: 503 });
  const providerResponse = await fetch(`https://api.razorpay.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`, {
    headers: { Authorization: "Basic " + Buffer.from(`${keyId}:${secret}`).toString("base64") },
    cache: "no-store",
  });
  const provider = await providerResponse.json().catch(() => ({}));
  if (!providerResponse.ok || provider.id !== subscriptionId || provider.plan_id == null) {
    return NextResponse.json({ error: "Razorpay subscription status could not be confirmed." }, { status: 502 });
  }

  const allowed = ["authenticated", "active", "pending"].includes(provider.status);
  if (!allowed) return NextResponse.json({ error: "Razorpay has not authorised this subscription yet." }, { status: 409 });

  const { error } = await admin.from("subscriptions").update({
    status: provider.status,
    razorpay_payment_id: paymentId,
    current_period_start: provider.current_start ? new Date(provider.current_start * 1000).toISOString() : row.trial_ends_at,
    current_period_end: provider.current_end ? new Date(provider.current_end * 1000).toISOString() : row.trial_ends_at,
    updated_at: new Date().toISOString(),
  }).eq("provider_subscription_id", subscriptionId).eq("user_id", user.id);
  if (error) return NextResponse.json({ error: "Payment was verified, but membership could not be updated. Please contact support." }, { status: 500 });

  return NextResponse.json({ verified: true, status: provider.status, plan: row.plan }, { headers: { "Cache-Control": "no-store" } });
}
