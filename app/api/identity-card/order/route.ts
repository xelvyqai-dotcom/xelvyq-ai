import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { CARD_PRICE_PAISE, CARD_PRODUCT_NAME, getActiveCardOwner, getRazorpayCredentials, isValidIndianPhone } from "../../../../lib/identity-card-orders";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if (!origin || (() => { try { return new URL(origin).origin !== request.nextUrl.origin; } catch { return true; } })()) {
    return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  }
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin") return NextResponse.json({ error: "Cross-site requests are not allowed." }, { status: 403 });
  try {
    const body = await request.json();
    const token = typeof body.token === "string" ? body.token : "";
    const owner = await getActiveCardOwner(token);
    if (!owner) return NextResponse.json({ error: "This membership card is not active. Open your personal card link and try again." }, { status: 404 });

    const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ").slice(0, 80) : "";
    const email = typeof body.email === "string" ? body.email.trim().slice(0, 120) : owner.email;
    const phone = typeof body.phone === "string" ? body.phone.replace(/\D/g, "").slice(-10) : "";
    const address1 = typeof body.address1 === "string" ? body.address1.trim().slice(0, 120) : "";
    const address2 = typeof body.address2 === "string" ? body.address2.trim().slice(0, 120) : "";
    const city = typeof body.city === "string" ? body.city.trim().slice(0, 60) : "";
    const state = typeof body.state === "string" ? body.state.trim().slice(0, 60) : "";
    const pincode = typeof body.pincode === "string" ? body.pincode.replace(/\D/g, "").slice(0, 6) : "";
    if (!name || !email.includes("@") || !isValidIndianPhone(phone) || !address1 || !city || !state || !/^\d{6}$/.test(pincode)) {
      return NextResponse.json({ error: "Enter a valid name, email, 10-digit Indian mobile number and complete Indian delivery address." }, { status: 400 });
    }

    const { keyId, keySecret } = getRazorpayCredentials();
    const receipt = "xqcard-" + randomUUID().replace(/-/g, "").slice(0, 20);
    const notes = {
      product: CARD_PRODUCT_NAME,
      owner_user_id: owner.userId,
      member_reference: owner.memberId,
      customer_name: name,
      customer_email: email,
      customer_phone: phone,
      address_line_1: address1,
      address_line_2: address2 || "-",
      city,
      state,
      pincode,
      country: "India",
      delivery: "Included - India",
      order_created_at: new Date().toISOString(),
    };
    const response = await fetch("https://api.razorpay.com/v1/orders", {
      method: "POST",
      headers: {
        Authorization: "Basic " + Buffer.from(keyId + ":" + keySecret).toString("base64"),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ amount: CARD_PRICE_PAISE, currency: "INR", receipt, notes }),
      cache: "no-store",
    });
    const order = await response.json();
    if (!response.ok || !order.id) {
      console.error("Razorpay card order creation failed", order?.error?.code || response.status);
      return NextResponse.json({ error: "We could not start checkout. Please try again in a moment." }, { status: 502 });
    }
    return NextResponse.json({
      keyId,
      orderId: order.id,
      amount: CARD_PRICE_PAISE,
      currency: "INR",
      name: "XELVYQ AI",
      description: "Physical NFC Identity Card · India delivery included",
      prefill: { name, email, contact: phone },
    }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Identity card order error", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not start card checkout." }, { status: 500 });
  }
}
