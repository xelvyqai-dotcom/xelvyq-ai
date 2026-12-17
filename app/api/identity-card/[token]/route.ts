import { NextRequest, NextResponse } from "next/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Identity card service is not configured.");
  return createAdminClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function decryptUserId(token: string, secret: string) {
  const bytes = Buffer.from(token, "base64url");
  if (bytes.length < 29 || bytes.length > 256) throw new Error("Invalid card link.");
  const iv = bytes.subarray(0, 12);
  const ciphertext = bytes.subarray(12);
  const material = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret + "|xelvyqai-public-card-v1"));
  const key = await crypto.subtle.importKey("raw", material, "AES-GCM", false, ["decrypt"]);
  const plaintext = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv as unknown as BufferSource }, key, ciphertext as unknown as BufferSource);
  return new TextDecoder().decode(plaintext);
}

export async function GET(_request: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!secret) throw new Error("Identity card service is not configured.");
    const userId = await decryptUserId(token, secret);
    const admin = adminClient();
    const { data, error } = await admin.auth.admin.getUserById(userId);
    const user = data.user;
    if (error || !user || user.app_metadata?.public_identity_card_token !== token || user.app_metadata?.public_identity_card_status !== "active" || !user.email_confirmed_at) {
      return NextResponse.json({ error: "This XELVYQ card link is invalid or has been revoked." }, { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    const name = String(user.app_metadata?.public_identity_card_name || user.user_metadata?.display_name || user.user_metadata?.full_name || user.user_metadata?.name || "XELVYQ MEMBER").trim().slice(0, 48);
    const memberId = String(user.app_metadata?.public_identity_member_id || "XELVYQ MEMBER");
    return NextResponse.json({ name, memberId, brand: "XELVYQ AI", status: "active", verification: "email_verified" }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "This XELVYQ card link is invalid or unavailable." }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
}
