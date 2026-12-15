import { createClient as createAdminClient } from "@supabase/supabase-js";

export const CARD_PRICE_PAISE = 19900;
export const CARD_PRODUCT_NAME = "XELVYQ AI Physical NFC Identity Card";

export function getRazorpayCredentials() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new Error("Card checkout is not configured. Please contact XELVYQ support.");
  return { keyId, keySecret };
}

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error("Identity card service is not configured.");
  return createAdminClient(url, serviceKey, { auth: { autoRefreshToken: false, persistSession: false } });
}

export async function getActiveCardOwner(token: string) {
  if (!/^[A-Za-z0-9_-]{30,256}$/.test(token)) return null;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error("Identity card service is not configured.");
  const bytes = Buffer.from(token, "base64url");
  if (bytes.length < 29 || bytes.length > 256) return null;
  const material = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(serviceKey + "|xelvyqai-public-card-v1"));
  const key = await crypto.subtle.importKey("raw", material, "AES-GCM", false, ["decrypt"]);
  let userId = "";
  try {
    const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes.subarray(0, 12) as unknown as BufferSource }, key, bytes.subarray(12) as unknown as BufferSource);
    userId = new TextDecoder().decode(plaintext);
  } catch { return null; }
  const admin = adminClient();
  const { data, error } = await admin.auth.admin.getUserById(userId);
  const user = data.user;
  if (error || !user || user.app_metadata?.public_identity_card_token !== token || user.app_metadata?.public_identity_card_status !== "active" || !user.email_confirmed_at) return null;
  return {
    userId: user.id,
    memberId: String(user.app_metadata?.public_identity_member_id || ""),
    email: String(user.email || ""),
  };
}

export async function recordCardOrder(userId: string, order: {
  orderId: string;
  paymentId: string;
  amount: number;
  currency: string;
  status: "paid";
  createdAt?: string;
}) {
  const admin = adminClient();
  const { data, error } = await admin.auth.admin.getUserById(userId);
  if (error || !data.user) throw new Error("Could not locate the XELVYQ card owner for this order.");
  const metadata = data.user.app_metadata || {};
  const existing = Array.isArray(metadata.xelvyqai_card_orders) ? metadata.xelvyqai_card_orders : [];
  const nextOrder = {
    orderId: order.orderId,
    paymentId: order.paymentId,
    amount: order.amount,
    currency: order.currency,
    status: order.status,
    createdAt: order.createdAt || new Date().toISOString(),
    product: CARD_PRODUCT_NAME,
  };
  const next = [nextOrder, ...existing.filter((item: any) => item?.orderId !== order.orderId)].slice(0, 50);
  const { error: updateError } = await admin.auth.admin.updateUserById(userId, {
    app_metadata: { ...metadata, xelvyqai_card_orders: next },
  });
  if (updateError) throw updateError;
}

export function isValidIndianPhone(phone: string) {
  return /^[6-9]\\d{9}$/.test(phone.replace(/\\D/g, ""));
}
