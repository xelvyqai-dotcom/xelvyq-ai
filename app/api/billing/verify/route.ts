import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });
    const body = await request.json();
    const paymentId = String(body?.razorpay_payment_id || "");
    const subscriptionId = String(body?.razorpay_subscription_id || "");
    const signature = String(body?.razorpay_signature || "");
    if (!/^pay_[A-Za-z0-9]+$/.test(paymentId) || !/^sub_[A-Za-z0-9]+$/.test(subscriptionId) || !/^[a-f0-9]{64}$/i.test(signature)) {
      return NextResponse.json({ error: "Invalid payment confirmation." }, { status: 400 });
    }
    const keyId = process.env.RAZORPAY_KEY_ID;
    const keySecret = process.env.RAZORPAY_KEY_SECRET;
    if (!keyId || !keySecret) return NextResponse.json({ error: "Payments are not configured." }, { status: 503 });

    const { data: record, error: lookupError } = await supabase.from("xelvyq_subscriptions")
      .select("user_id, plan, status").eq("razorpay_subscription_id", subscriptionId).maybeSingle();
    if (lookupError || !record || record.user_id !== user.id) return NextResponse.json({ error: "Subscription not found for this account." }, { status: 404 });

    const expected = createHmac("sha256", keySecret).update(paymentId + "|" + subscriptionId).digest();
    const received = Buffer.from(signature, "hex");
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      return NextResponse.json({ error: "Payment signature could not be verified." }, { status: 400 });
    }
    const response = await fetch("https://api.razorpay.com/v1/subscriptions/" + encodeURIComponent(subscriptionId), {
      headers: { Authorization: "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64") }, cache: "no-store",
    });
    const remote = await response.json();
    if (!response.ok || !["authenticated", "active"].includes(remote.status)) {
      return NextResponse.json({ error: "Your recurring payment authorisation is not active yet. Please check your Razorpay confirmation." }, { status: 409 });
    }
    const { error: updateError } = await supabase.from("xelvyq_subscriptions").update({
      status: remote.status, razorpay_payment_id: paymentId, updated_at: new Date().toISOString(),
    }).eq("razorpay_subscription_id", subscriptionId).eq("user_id", user.id);
    if (updateError) return NextResponse.json({ error: "Payment is verified, but membership update is delayed. Please refresh shortly." }, { status: 503 });
    return NextResponse.json({ success: true, plan: record.plan, status: remote.status });
  } catch (error) {
    console.error("Subscription verification failed:", error);
    return NextResponse.json({ error: "Unable to verify payment right now." }, { status: 500 });
  }
}
