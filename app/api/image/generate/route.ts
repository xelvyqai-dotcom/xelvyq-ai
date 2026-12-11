import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";

export const runtime = "nodejs";
export const maxDuration = 15;
const MODEL = "fal-ai/flux/schnell";
const LIMIT = 5;
const WINDOW = 24 * 60 * 60 * 1000;
const SCRIPT = [
  "local count = redis.call('INCR', KEYS[1])",
  "if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end",
  "local ttl = redis.call('PTTL', KEYS[1])",
  "if count > tonumber(ARGV[2]) then return {0, ttl, count} end",
  "return {1, ttl, count}",
].join("\n");

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}
function sameOrigin(request: NextRequest) {
  const source = request.headers.get("origin") || request.headers.get("referer");
  if (!source) return false;
  try { return new URL(source).origin === request.nextUrl.origin; } catch { return false; }
}
async function enforceLimit(request: NextRequest) {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  const ip = request.headers.get("x-real-ip") || request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (!url || !token || !ip || ip.length > 64) throw new Error("Image generation is paused until usage protection is available.");
  const digest = createHash("sha256").update(ip).digest("hex");
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(["EVAL", SCRIPT, "1", "xelvyq:image-daily:" + digest, String(WINDOW), String(LIMIT)]),
    cache: "no-store", signal: AbortSignal.timeout(2500),
  });
  if (!response.ok) throw new Error("Usage protection is temporarily unavailable.");
  const data = await response.json() as { result?: unknown };
  if (!Array.isArray(data.result) || data.result.length < 2) throw new Error("Usage protection returned an invalid response.");
  const [allowed, ttl] = data.result.map(Number);
  return allowed === 1 ? 0 : Math.max(1, Math.ceil(ttl / 1000));
}

export async function POST(request: NextRequest) {
  if (!sameOrigin(request)) return fail("Request origin could not be verified.", 403);
  const key = process.env.FAL_KEY;
  if (!key) return fail("Image generation is not activated. The site owner must configure the provider key.", 503);
  const body = await request.json().catch(() => null) as Record<string, unknown> | null;
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  const aspectRatio = body?.aspectRatio;
  if (prompt.length < 10 || prompt.length > 3000) return fail("Prompt must be between 10 and 3,000 characters.", 400);
  if (!["1:1", "16:9", "9:16", "4:3", "3:4"].includes(String(aspectRatio))) return fail("Choose a supported image ratio.", 400);
  try {
    const retry = await enforceLimit(request);
    if (retry) return NextResponse.json({ error: "Daily image generation limit reached. Try again after it resets." }, { status: 429, headers: { "Retry-After": String(retry), "Cache-Control": "no-store" } });
  } catch (reason) {
    return fail(reason instanceof Error ? reason.message : "Image usage protection is unavailable.", 503);
  }
  try {
    const response = await fetch("https://queue.fal.run/" + MODEL, {
      method: "POST",
      headers: { Authorization: "Key " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ prompt, image_size: aspectRatio === "16:9" ? "landscape_16_9" : aspectRatio === "9:16" ? "portrait_16_9" : aspectRatio === "4:3" ? "landscape_4_3" : aspectRatio === "3:4" ? "portrait_4_3" : "square", num_images: 1, enable_safety_checker: true }),
      cache: "no-store", signal: AbortSignal.timeout(12_000),
    });
    const data = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok) return fail(typeof data.detail === "string" ? data.detail : "The image provider could not accept this request.", response.status >= 500 ? 502 : response.status);
    if (typeof data.request_id !== "string" || !/^[0-9a-f-]{36}$/i.test(data.request_id)) return fail("The image provider returned an invalid job reference.", 502);
    return NextResponse.json({ requestId: data.request_id, status: "IN_QUEUE", model: "FLUX Schnell" }, { headers: { "Cache-Control": "no-store" } });
  } catch { return fail("Could not connect to the image provider. Please retry.", 502); }
}
