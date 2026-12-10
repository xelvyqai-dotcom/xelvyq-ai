import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PLANS = {
  basic: { env: "RAZORPAY_BASIC_PLAN_ID", amount: 299, trialDays: 7, label: "XELVYQ Basic" },
  pro: { env: "RAZORPAY_PRO_PLAN_ID", amount: 499, trialDays: 0, label: "XELVYQ Pro" },
  ultra: { env: "RAZORPAY_ULTRA_PLAN_ID", amount: 999, trialDays: 0, label: "XELVYQ Ultra" },
} as const;

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || new URL(origin).origin !== request.nextUrl.origin) return jsonError("Request origin is not allowed.", 403);

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!keyId || !keySecret || !supabaseUrl || !serviceKey) return jsonError("Billing is not fully configured yet.", 503);

  let body: { plan?: string };
  try { body = await request.json(); } catch { return jsonError("Invalid request.", 400); }
  if (!body.plan || !(body.plan in PLANS)) return jsonError("Choose a valid subscription plan.", 400);
  const plan = PLANS[body.plan as keyof typeof PLANS];
  const planId = process.env[plan.env];
  if (!planId) return jsonError(`${plan.label} checkout is not configured yet.`, 503);

  const auth = await createClient();
  const { data: { user }, error: authError } = await auth.auth.getUser();
  if (authError || !user) return jsonError("Please sign in before subscribing.", 401);

  const admin = createAdminClient(supabaseUrl, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { data: existing } = await admin.from("subscriptions").select("provider_subscription_id,status").eq("user_id", user.id).maybeSingle();
  if (existing?.provider_subscription_id && ["created", "authenticated", "active", "pending"].includes(existing.status)) {
    return jsonError("You already have a subscription in progress or active. Manage it before starting another.", 409);
  }

  const now = Math.floor(Date.now() / 1000);
  const trialEndsAt = plan.trialDays ? now + plan.trialDays * 86400 : null;
  const payload: Record<string, unknown> = {
    plan_id: planId,
    total_count: 1200,
    quantity: 1,
    customer_notify: true,
    notes: { xelvyq_user_id: user.id, xelvyq_plan: body.plan },
  };
  if (trialEndsAt) payload.start_at = trialEndsAt;

  const response = await fetch("https://api.razorpay.com/v1/subscriptions", {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${keyId}:${keySecret}`).toString("base64"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok || typeof result.id !== "string") {
    return jsonError("Razorpay could not create this subscription. Please try again or contact support.", 502);
  }

  const { error: saveError } = await admin.from("subscriptions").upsert({
    user_id: user.id,
    plan: body.plan,
    status: result.status || "created",
    billing_period: "monthly",
    provider: "razorpay",
    provider_subscription_id: result.id,
    trial_ends_at: trialEndsAt ? new Date(trialEndsAt * 1000).toISOString() : null,
    current_period_start: trialEndsAt ? new Date(trialEndsAt * 1000).toISOString() : null,
    updated_at: new Date().toISOString(),
  }, { onConflict: "user_id" });

  if (saveError) {
    // Do not expose an untracked subscription link. The created provider subscription
    // remains non-entitled and must be reconciled by an operator.
    return jsonError("Subscription was created but could not be linked to your account. Please contact support before retrying.", 500);
  }

  return NextResponse.json({
    keyId,
    subscriptionId: result.id,
    plan: body.plan,
    amount: plan.amount,
    trialEndsAt: trialEndsAt ? new Date(trialEndsAt * 1000).toISOString() : null,
    customerEmail: user.email ?? "",
  }, { headers: { "Cache-Control": "no-store" } });
}
