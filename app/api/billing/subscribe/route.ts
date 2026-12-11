import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
const PLANS = { pro: { amount: 49900, name: "XELVYQ AI Pro" }, ultra: { amount: 99900, name: "XELVYQ AI Ultra" } } as const;

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Please sign in before subscribing." }, { status: 401 });

    const body = await request.json().catch(() => ({}));
    const planKey = body?.plan as keyof typeof PLANS;
    const plan = PLANS[planKey];
    if (!plan) return NextResponse.json({ error: "Choose a valid paid plan." }, { status: 400 });

    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) return NextResponse.json({ error: "Payments are not configured yet. Please try again later." }, { status: 503 });

    const auth = "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64");
    const planResponse = await fetch("https://api.razorpay.com/v1/plans", {
      method: "POST", headers: { Authorization: auth, "Content-Type": "application/json" },
      body: JSON.stringify({ period: "monthly", interval: 1, item: { name: plan.name, amount: plan.amount, currency: "INR", description: plan.name + " monthly membership" } }),
      cache: "no-store",
    });
    const planData = await planResponse.json();
    if (!planResponse.ok || !planData.id) return NextResponse.json({ error: "Could not prepare the subscription plan. Please contact support." }, { status: 502 });

    const subscriptionResponse = await fetch("https://api.razorpay.com/v1/subscriptions", {
      method: "POST", headers: { Authorization: auth, "Content-Type": "application/json" },
      body: JSON.stringify({ plan_id: planData.id, total_count: 120, quantity: 1, customer_notify: 1, notes: { user_id: user.id, plan: planKey, email: user.email || "" } }),
      cache: "no-store",
    });
    const subscription = await subscriptionResponse.json();
    if (!subscriptionResponse.ok || !subscription.id) return NextResponse.json({ error: "Could not create your subscription. Please try again." }, { status: 502 });

    const { error: saveError } = await supabase.from("xelvyq_subscriptions").upsert({
      user_id: user.id, razorpay_subscription_id: subscription.id, plan: planKey,
      status: subscription.status || "created", amount: plan.amount, currency: "INR",
      updated_at: new Date().toISOString(),
    }, { onConflict: "razorpay_subscription_id" });
    if (saveError) {
      // Do not expose an untracked checkout to the customer.
      await fetch("https://api.razorpay.com/v1/subscriptions/" + encodeURIComponent(subscription.id) + "/cancel", {
        method: "POST", headers: { Authorization: auth, "Content-Type": "application/json" },
        body: JSON.stringify({ cancel_at_cycle_end: 0 }), cache: "no-store",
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
