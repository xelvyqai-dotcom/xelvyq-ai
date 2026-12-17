import { NextRequest, NextResponse } from "next/server";
import { randomBytes } from "node:crypto";
import { createClient } from "../../../lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";

export const runtime = "nodejs";
const siteUrl = "https://xelvyqai.live";

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Identity card service is not configured.");
  return createAdminClient(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

async function encryptUserId(userId: string, secret: string) {
  const material = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(secret + "|xelvyqai-public-card-v1"));
  const key = await crypto.subtle.importKey("raw", material, "AES-GCM", false, ["encrypt"]);
  const iv = randomBytes(12);
  const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as unknown as BufferSource }, key, new TextEncoder().encode(userId));
  return Buffer.concat([iv, Buffer.from(encrypted)]).toString("base64url");
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return NextResponse.json({ error: "Sign in to create your personal XELVYQ card." }, { status: 401 });

    let displayName = "";
    let action = "";
    try {
      const body = await request.json();
      if (typeof body.displayName === "string") displayName = body.displayName.trim().replace(/\s+/g, " ").slice(0, 48);
      if (typeof body.action === "string") action = body.action;
    } catch {
      return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
    }
    if (action && action !== "activate" && action !== "revoke") {
      return NextResponse.json({ error: "Unsupported identity card action." }, { status: 400 });
    }
    if (!user.email_confirmed_at) {
      return NextResponse.json({ status: "pending_email_verification", error: "Verify your email address before activating your XELVYQ membership card." }, { status: 403, headers: { "Cache-Control": "no-store" } });
    }

    const admin = adminClient();
    const { data: latest } = await admin.auth.admin.getUserById(user.id);
    let account = latest.user || user;
    if (displayName) {
      const { data: updated, error: nameError } = await admin.auth.admin.updateUserById(user.id, {
        app_metadata: { ...account.app_metadata, public_identity_card_name: displayName },
      });
      if (nameError || !updated.user) return NextResponse.json({ error: "Could not save your card name." }, { status: 400 });
      account = updated.user;
    }
    if (action === "revoke") {
      const { error: revokeError } = await admin.auth.admin.updateUserById(user.id, { app_metadata: { ...account.app_metadata, public_identity_card_status: "revoked" } });
      if (revokeError) throw revokeError;
      return NextResponse.json({ ok: true, status: "revoked" }, { headers: { "Cache-Control": "no-store" } });
    }
    const secret = process.env.SUPABASE_SERVICE_ROLE_KEY!;
    let token = typeof account.app_metadata?.public_identity_card_token === "string" ? account.app_metadata.public_identity_card_token : "";
    let memberId = typeof account.app_metadata?.public_identity_member_id === "string" ? account.app_metadata.public_identity_member_id : "";
    if (!token || !memberId) {
      token = await encryptUserId(user.id, secret);
      memberId = "XQ-" + randomBytes(5).toString("hex").toUpperCase();
      const { error: updateError } = await admin.auth.admin.updateUserById(user.id, {
        app_metadata: { ...account.app_metadata, public_identity_card_token: token, public_identity_member_id: memberId, public_identity_card_status: "active" },
      });
      if (updateError) throw updateError;
    }
    if (account.app_metadata?.public_identity_card_status !== "active") {
      const { error: statusError } = await admin.auth.admin.updateUserById(user.id, { app_metadata: { ...account.app_metadata, public_identity_card_token: token, public_identity_member_id: memberId, public_identity_card_status: "active" } });
      if (statusError) throw statusError;
    }
    const name = String(account.app_metadata?.public_identity_card_name || account.user_metadata?.display_name || account.user_metadata?.full_name || account.user_metadata?.name || account.email?.split("@")[0] || "XELVYQ MEMBER");
    return NextResponse.json({ ok: true, status: "active", name, memberId, cardUrl: siteUrl + "/identity-card/" + token }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not create your digital card." }, { status: 500 });
  }
}
