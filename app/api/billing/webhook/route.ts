import { NextRequest, NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { createClient as createAdminClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret || !url || !serviceKey) return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });

  const rawBody = Buffer.from(await request.arrayBuffer());
  const signature = request.headers.get("x-razorpay-signature") || "";
  if (!/^[a-f0-9]{64}$/i.test(signature)) return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  const expected = createHmac("sha256", secret).update(rawBody).digest();
  const supplied = Buffer.from(signature, "hex");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  let event: any;
  try { event = JSON.parse(rawBody.toString("utf8")); } catch { return NextResponse.json({ error: "Invalid JSON." }, { status: 400 }); }
  const eventId = request.headers.get("x-razorpay-event-id");
  const eventType = typeof event.event === "string" ? event.event : "";
  const subscription = event.payload?.subscription?.entity;
  if (!eventId || !eventType || !subscription?.id) return NextResponse.json({ received: true });

  const admin = createAdminClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
  const { error: receiptError } = await admin.from("razorpay_webhook_events").insert({ event_id: eventId, event_type: eventType });
  if (receiptError) {
    if (receiptError.code === "23505") return NextResponse.json({ received: true, duplicate: true });
    return NextResponse.json({ error: "Could not record webhook event." }, { status: 500 });
  }

  const statusMap: Record<string, string> = {
    "subscription.authenticated": "authenticated",
    "subscription.activated": "active",
    "subscription.charged": "active",
    "subscription.pending": "pending",
    "subscription.halted": "halted",
    "subscription.cancelled": "cancelled",
    "subscription.completed": "completed",
    "subscription.paused": "pending",
    "subscription.resumed": "active",
  };
  const status = statusMap[eventType];
  if (!status) return NextResponse.json({ received: true, ignored: true });

  const update: Record<string, unknown> = {
    status,
    last_razorpay_event_id: eventId,
    updated_at: new Date().toISOString(),
  };
  if (subscription.current_start) update.current_period_start = new Date(subscription.current_start * 1000).toISOString();
  if (subscription.current_end) update.current_period_end = new Date(subscription.current_end * 1000).toISOString();
  if (subscription.ended_at) update.cancel_at_period_end = false;
  const paymentId = event.payload?.payment?.entity?.id;
  if (typeof paymentId === "string") update.razorpay_payment_id = paymentId;

  const { error } = await admin.from("subscriptions").update(update).eq("provider_subscription_id", subscription.id);
  if (error) {
    await admin.from("razorpay_webhook_events").delete().eq("event_id", eventId);
    return NextResponse.json({ error: "Could not update subscription." }, { status: 500 });
  }
  return NextResponse.json({ received: true });
}
