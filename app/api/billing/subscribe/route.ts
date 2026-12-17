import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const PLANS = {
  pro: { amount: 49900, name: "XELVYQ AI Pro", envKey: "RAZORPAY_PRO_PLAN_ID" },
  ultra: { amount: 99900, name: "XELVYQ AI Ultra", envKey: "RAZORPAY_ULTRA_PLAN_ID" },
} as const;

const isRazorpayKey = (value: string) => /^rzp_(live|test)_[A-Za-z0-9]+$/.test(value);
const isRazorpayPlan = (value: string) => /^plan_[A-Za-z0-9]+$/.test(value);

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || (() => { try { return new URL(origin).origin !== request.nextUrl.origin; } catch { return true; } })()) {
    return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  }
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return NextResponse.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: "Please sign in before subscribing." }, { status: 401 });
    }

    const body = await request.json().catch(() => ({}));
    const planKey = body?.plan as keyof typeof PLANS;
    const plan = PLANS[planKey];
    if (!plan) {
      return NextResponse.json({ error: "Choose a valid paid plan." }, { status: 400 });
    }

    const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
    const planId = process.env[plan.envKey]?.trim() || "";

    if (!isRazorpayKey(keyId) || !keySecret) {
      console.error("Razorpay checkout configuration is missing or malformed.");
      return NextResponse.json({ error: "Secure payments are temporarily unavailable. Please contact support." }, { status: 503 });
    }
    if (!isRazorpayPlan(planId)) {
      console.error(`Razorpay plan configuration is missing or malformed for ${planKey}.`);
      return NextResponse.json({ error: "This membership plan is not configured yet. Please contact support." }, { status: 503 });
    }

    const auth = "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64");
    const subscriptionResponse = await fetch("https://api.razorpay.com/v1/subscriptions", {
      method: "POST",
      headers: { Authorization: auth, "Content-Type": "application/json" },
      body: JSON.stringify({
        plan_id: planId,
        total_count: 120,
        quantity: 1,
        customer_notify: 1,
        notes: { user_id: user.id, plan: planKey, email: user.email || "" },
      }),
      cache: "no-store",
    });
    const subscription = await subscriptionResponse.json().catch(() => ({}));
    if (!subscriptionResponse.ok || typeof subscription.id !== "string" || !/^sub_[A-Za-z0-9]+$/.test(subscription.id)) {
      console.error("Razorpay subscription creation failed:", subscription.error?.description || subscriptionResponse.status);
      return NextResponse.json({ error: "Could not create your subscription. Please check your payment setup or try again." }, { status: 502 });
    }

    const { error: saveError } = await supabase.from("xelvyq_subscriptions").upsert({
      user_id: user.id,
      razorpay_subscription_id: subscription.id,
      plan: planKey,
      status: subscription.status || "created",
      amount: plan.amount,
      currency: "INR",
      updated_at: new Date().toISOString(),
    }, { onConflict: "razorpay_subscription_id" });

    if (saveError) {
      await fetch("https://api.razorpay.com/v1/subscriptions/" + encodeURIComponent(subscription.id) + "/cancel", {
        method: "POST",
        headers: { Authorization: auth, "Content-Type": "application/json" },
        body: JSON.stringify({ cancel_at_cycle_end: 0 }),
        cache: "no-store",
      }).catch(() => undefined);
      console.error("Subscription persistence failed:", saveError.message);
      return NextResponse.json({ error: "Membership setup is temporarily unavailable. Please contact support." }, { status: 503 });
    }

    return NextResponse.json({ keyId, subscriptionId: subscription.id, plan: planKey, amount: plan.amount });
  } catch (error) {
    console.error("Subscription creation failed:", error);
    return NextResponse.json({ error: "Unable to start checkout right now." }, { status: 500 });
  }
}
