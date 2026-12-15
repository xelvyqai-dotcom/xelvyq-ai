import { createHmac, timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { CARD_PRICE_PAISE, getActiveCardOwner, getRazorpayCredentials, recordCardOrder } from "../../../../lib/identity-card-orders";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const token = typeof body.token === "string" ? body.token : "";
    const orderId = typeof body.orderId === "string" ? body.orderId : "";
    const paymentId = typeof body.paymentId === "string" ? body.paymentId : "";
    const signature = typeof body.signature === "string" ? body.signature : "";
    const owner = await getActiveCardOwner(token);
    if (!owner) return NextResponse.json({ error: "This membership card is not active." }, { status: 404 });
    if (!/^order_[A-Za-z0-9]+$/.test(orderId) || !/^pay_[A-Za-z0-9]+$/.test(paymentId) || !/^[a-f0-9]{64}$/i.test(signature)) {
      return NextResponse.json({ error: "Payment details are incomplete." }, { status: 400 });
    }

    const { keyId, keySecret } = getRazorpayCredentials();
    const expected = createHmac("sha256", keySecret).update(orderId + "|" + paymentId).digest();
    const received = Buffer.from(signature, "hex");
    if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
      return NextResponse.json({ error: "Payment signature could not be verified." }, { status: 400 });
    }

    const auth = "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64");
    const paymentResponse = await fetch("https://api.razorpay.com/v1/payments/" + encodeURIComponent(paymentId), {
      headers: { Authorization: auth }, cache: "no-store",
    });
    const payment = await paymentResponse.json();
    if (!paymentResponse.ok || payment.order_id !== orderId || payment.status !== "captured" || payment.amount !== CARD_PRICE_PAISE || payment.currency !== "INR") {
      return NextResponse.json({ error: "Payment is not yet captured. If money was deducted, please contact support with your Razorpay payment ID." }, { status: 409 });
    }
    const orderResponse = await fetch("https://api.razorpay.com/v1/orders/" + encodeURIComponent(orderId), {
      headers: { Authorization: auth }, cache: "no-store",
    });
    const order = await orderResponse.json();
    if (!orderResponse.ok || order.amount !== CARD_PRICE_PAISE || order.currency !== "INR" || order.status !== "paid" || order.notes?.member_reference !== owner.memberId) {
      return NextResponse.json({ error: "Order details did not match this membership card." }, { status: 409 });
    }
    await recordCardOrder(owner.userId, { orderId, paymentId, amount: CARD_PRICE_PAISE, currency: "INR", status: "paid" });
    return NextResponse.json({
      ok: true,
      status: "paid",
      orderId,
      paymentId,
      amount: CARD_PRICE_PAISE,
      currency: "INR",
      message: "Payment confirmed. Your physical XELVYQ AI NFC card order has been recorded in Razorpay. Our team will arrange dispatch using the delivery details supplied at checkout.",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Identity card payment verification error", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "We could not verify this payment. Please contact XELVYQ support before trying to pay again." }, { status: 500 });
  }
}
