import { NextRequest, NextResponse } from "next/server";
import { createClient as createSupabaseAdmin } from "@supabase/supabase-js";
import { createClient } from "../../../../lib/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Security event storage is not configured.");
  return createSupabaseAdmin(url, key, { auth: { autoRefreshToken: false, persistSession: false } });
}

function clean(value: unknown, max = 180) {
  return typeof value === "string" ? value.replace(/[\r\n\t]+/g, " ").slice(0, max) : "";
}

function classify(event: any) {
  const type = clean(event?.type || event?.eventType || event?.category || "platform_event", 80).toLowerCase();
  const rawMessage = clean(event?.message || event?.msg || event?.summary || event?.description || event?.rule || event?.action || type, 500);
  const message = rawMessage.toLowerCase();
  const sourceName = clean(event?.source || event?.project || "vercel-log-drain", 60).toLowerCase();\n  const explicitSecurity = /firewall|waf|bot.?protection|security|intrusion|unauthori[sz]ed|forbidden|sql.?injection|cross.?site|xss|remote.?code|credential.?stuff|brute.?force|account.?takeover/.test(sourceName + " " + type + " " + message);
  if (!explicitSecurity) return null;
  const critical = /account.?takeover|credential.?stuff|brute.?force|remote.?code|confirmed.?intrusion|data.?exfiltration/.test(message);
  const high = /sql.?injection|cross.?site|\bxss\b|unauthori[sz]ed|intrusion|blocked attack|malicious/.test(message);
  const severity = critical ? "critical" : high ? "high" : "warning";
  const metadata = {
    deploymentId: clean(event?.deploymentId, 100),
    requestId: clean(event?.requestId || event?.id, 100),
    region: clean(event?.region, 40),
    rule: clean(event?.rule || event?.ruleName, 100),
  };
  return {
    source: clean(event?.source || event?.project || "vercel-log-drain", 60),
    event_type: type,
    severity,
    summary: rawMessage || "Security-related platform event",
    host: clean(event?.host || event?.hostname || event?.domain, 180) || null,
    path: clean(event?.path || event?.url || event?.requestPath, 240) || null,
    status_code: Number.isInteger(event?.statusCode) ? event.statusCode : null,
    occurred_at: event?.timestamp && !Number.isNaN(Date.parse(event.timestamp)) ? new Date(event.timestamp).toISOString() : new Date().toISOString(),
    metadata,
  };
}

export async function POST(request: NextRequest) {
  const expected = process.env.SECURITY_INGEST_TOKEN;
  const authorization = request.headers.get("authorization") || "";
  if (!expected || authorization !== `Bearer ${expected}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const body = await request.json();
    const incoming = Array.isArray(body) ? body : Array.isArray(body?.events) ? body.events : [body];
    if (!incoming.length || incoming.length > 100) return NextResponse.json({ error: "Send between 1 and 100 events." }, { status: 400 });
    const rows = incoming.map(classify).filter(Boolean);
    if (!rows.length) return NextResponse.json({ accepted: incoming.length, recorded: 0, note: "No security-pattern events matched." }, { headers: { "Cache-Control": "no-store" } });
    const { error } = await adminClient().from("security_events").insert(rows);
    if (error) {
      console.error("security_event_insert_failed", error.message);
      return NextResponse.json({ error: "Security event storage failed." }, { status: 503 });
    }
    return NextResponse.json({ accepted: incoming.length, recorded: rows.length }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("security_event_ingest_error", error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ error: "Security event ingestion is unavailable." }, { status: 503 });
  }
}

export async function GET() {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user?.email_confirmed_at) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const allowed = (process.env.XELVYQ_ADMIN_EMAILS || "").split(",").map(v => v.trim().toLowerCase()).filter(Boolean);
    if (!allowed.includes((user.email || "").trim().toLowerCase())) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    const [{ data: factors, error: factorsError }, { data: assurance, error: assuranceError }] = await Promise.all([
      supabase.auth.mfa.listFactors(),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    ]);
    const hasVerifiedTotp = (factors?.totp || []).some((factor) => factor.status === "verified");
    if (factorsError || assuranceError || !hasVerifiedTotp || assurance?.currentLevel !== "aal2") {
      return NextResponse.json({ error: "Founder MFA verification required." }, { status: 403 });
    }
    const { data, error } = await adminClient().from("security_events").select("id,source,event_type,severity,summary,host,path,status_code,occurred_at,created_at,metadata").order("created_at", { ascending: false }).limit(50);
    if (error) throw error;
    return NextResponse.json({ events: data || [], checkedAt: new Date().toISOString() }, { headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch {
    return NextResponse.json({ error: "Security monitoring data is not available. Check the database migration and server configuration." }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
