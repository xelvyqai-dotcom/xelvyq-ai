import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  const signature = request.headers.get("x-razorpay-signature") || "";
  if (!secret || !/^[a-f0-9]{64}$/i.test(signature)) return NextResponse.json({ error: "Invalid webhook configuration or signature." }, { status: 400 });
  const raw = Buffer.from(await request.arrayBuffer());
  const expected = createHmac("sha256", secret).update(raw).digest();
  const received = Buffer.from(signature, "hex");
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return NextResponse.json({ error: "Invalid signature." }, { status: 400 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return NextResponse.json({ error: "Webhook storage is not configured." }, { status: 503 });
  try {
    const payload = JSON.parse(raw.toString("utf8"));
    const event = String(payload?.event || "");
    const subscription = payload?.payload?.subscription?.entity;
    const id = subscription?.id;
    if (!id) return NextResponse.json({ received: true });
    const statusByEvent: Record<string, string> = {
      "subscription.activated": "active", "subscription.authenticated": "authenticated",
      "subscription.charged": "active", "subscription.pending": "pending",
      "subscription.halted": "halted", "subscription.cancelled": "cancelled",
      "subscription.completed": "completed",
    };
    const status = statusByEvent[event];
    if (status) {
      const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
      const { error } = await admin.from("xelvyq_subscriptions").update({
        status, updated_at: new Date().toISOString(),
      }).eq("razorpay_subscription_id", id);
      if (error) {
        console.error("Razorpay webhook persistence failed:", error.message);
        return NextResponse.json({ error: "Could not save subscription event." }, { status: 503 });
      }
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook processing failed:", error);
    return NextResponse.json({ error: "Invalid webhook payload." }, { status: 400 });
  }
}
