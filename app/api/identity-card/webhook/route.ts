import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { CARD_PRICE_PAISE, CARD_PRODUCT_NAME, getRazorpayCredentials, recordCardOrder } from "../../../../lib/identity-card-orders";
import { createClient as createAdminClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Identity card service is not configured.");
  return createAdminClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

export async function POST(request: NextRequest) {
  try {
    const webhookSecret = process.env.RAZORPAY_CARD_WEBHOOK_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) return NextResponse.json({ error: "Card payment webhook is not configured." }, { status: 503 });
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") || "";
    if (!/^[a-f0-9]{64}$/i.test(signature)) return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
    const expected = createHmac("sha256", webhookSecret).update(rawBody).digest();
    const received = Buffer.from(signature, "hex");
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      return NextResponse.json({ error: "Webhook signature verification failed." }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    if (!["payment.captured", "order.paid"].includes(event.event)) {
      return NextResponse.json({ ok: true, ignored: true }, { status: 200 });
    }

    const payment = event.payload?.payment?.entity;
    let order = event.payload?.order?.entity;
    const paymentId = typeof payment?.id === "string" ? payment.id : "";
    const orderId = typeof payment?.order_id === "string" ? payment.order_id : typeof order?.id === "string" ? order.id : "";
    if (!paymentId || !orderId) return NextResponse.json({ error: "Webhook is missing payment/order details." }, { status: 400 });

    const { keyId, keySecret } = getRazorpayCredentials();
    if (!order) {
      const response = await fetch("https://api.razorpay.com/v1/orders/" + encodeURIComponent(orderId), {
        headers: { Authorization: "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64") },
        cache: "no-store",
      });
      order = await response.json();
      if (!response.ok) return NextResponse.json({ error: "Could not retrieve Razorpay order." }, { status: 502 });
    }

    if (payment.status !== "captured" || payment.amount !== CARD_PRICE_PAISE || payment.currency !== "INR" ||
      order.id !== orderId || order.amount !== CARD_PRICE_PAISE || order.currency !== "INR" ||
      order.status !== "paid" || order.notes?.product !== CARD_PRODUCT_NAME) {
      return NextResponse.json({ error: "Payment does not match the XELVYQ physical card order." }, { status: 409 });
    }

    const userId = typeof order.notes?.owner_user_id === "string" ? order.notes.owner_user_id : "";
    const memberReference = typeof order.notes?.member_reference === "string" ? order.notes.member_reference : "";
    if (!userId || !memberReference) return NextResponse.json({ error: "Order owner reference is missing." }, { status: 400 });
    const admin = adminClient();
    const { data, error } = await admin.auth.admin.getUserById(userId);
    const user = data.user;
    if (error || !user || user.app_metadata?.public_identity_member_id !== memberReference) {
      return NextResponse.json({ error: "Order owner could not be verified." }, { status: 403 });
    }

    await recordCardOrder(userId, {
      orderId,
      paymentId,
      amount: CARD_PRICE_PAISE,
      currency: "INR",
      status: "paid",
      createdAt: order.created_at ? new Date(order.created_at * 1000).toISOString() : undefined,
    });
    return NextResponse.json({ ok: true, recorded: true, orderId }, { status: 200 });
  } catch (error) {
    console.error("Identity card webhook error", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Could not process card payment webhook." }, { status: 500 });
  }
}
