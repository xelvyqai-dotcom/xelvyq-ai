import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";

export const runtime = "nodejs";
export const maxDuration = 60;

const API_BASE = "https://api.replicate.com/v1";
const WINDOW_MS = 60 * 60 * 1000;
const LIMIT = 3;
const RATE_SCRIPT = [
  "local count = redis.call('INCR', KEYS[1])",
  "if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end",
  "local ttl = redis.call('PTTL', KEYS[1])",
  "if count > tonumber(ARGV[2]) then return {0, ttl, count} end",
  "return {1, ttl, count}",
].join("\\n");

function enabled() {
  return process.env.STUDIO_GENERATION_ENABLED === "true"
    && Boolean(process.env.REPLICATE_API_TOKEN)
    && Boolean(process.env.REPLICATE_VIDEO_MODEL)
    && Boolean(process.env.UPSTASH_REDIS_REST_URL)
    && Boolean(process.env.UPSTASH_REDIS_REST_TOKEN);
}

function jsonError(message: string, status: number, retryAfter?: number) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (retryAfter) headers.set("Retry-After", String(retryAfter));
  return NextResponse.json({ error: message }, { status, headers });
}

async function rateLimit(request: NextRequest) {
  const ip = request.headers.get("x-real-ip") || request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (!ip) throw new Error("Client network identity is unavailable.");
  const key = "xelvyq:studio-video:" + createHash("sha256").update(ip).digest("hex");
  const url = process.env.UPSTASH_REDIS_REST_URL!;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN!;
  const response = await fetch(url, {
    method: "POST",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(["EVAL", RATE_SCRIPT, "1", key, String(WINDOW_MS), String(LIMIT)]),
    cache: "no-store",
    signal: AbortSignal.timeout(2500),
  });
  if (!response.ok) throw new Error("Shared generation protection is unavailable.");
  const result = (await response.json()) as { result?: number[]; error?: string };
  if (result.error || !Array.isArray(result.result) || result.result.length < 2) throw new Error("Generation protection returned an invalid response.");
  const [allowed, ttl] = result.result.map(Number);
  return allowed === 1 ? 0 : Math.max(1, Math.ceil(ttl / 1000));
}

function headers() {
  return {
    Authorization: "Bearer " + process.env.REPLICATE_API_TOKEN,
    "Content-Type": "application/json",
  };
}

export async function GET(request: NextRequest) {
  if (request.nextUrl.searchParams.get("id")) {
    if (!enabled()) return jsonError("Video generation is not enabled.", 503);
    const id = request.nextUrl.searchParams.get("id")!;
    if (!/^[a-f0-9-]{12,80}$/i.test(id)) return jsonError("Invalid generation identifier.", 400);
    try {
      const response = await fetch(API_BASE + "/predictions/" + encodeURIComponent(id), {
        headers: headers(), cache: "no-store", signal: AbortSignal.timeout(10000),
      });
      const data = await response.json();
      if (!response.ok) return jsonError("The video provider could not return this job.", response.status);
      return NextResponse.json({ id: data.id, status: data.status, output: data.output ?? null, error: data.error ?? null }, { headers: { "Cache-Control": "no-store" } });
    } catch {
      return jsonError("Video status is temporarily unavailable.", 503);
    }
  }
  return NextResponse.json({ enabled: enabled() }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  if (!enabled()) return jsonError("Video generation is not connected yet. Configure the server-side provider and shared rate-limit settings first.", 503);
  const origin = request.headers.get("origin");
  try {
    if (!origin || new URL(origin).origin !== request.nextUrl.origin) return jsonError("Request origin could not be verified.", 403);
  } catch {
    return jsonError("Request origin could not be verified.", 403);
  }
  let body: { prompt?: unknown; aspect_ratio?: unknown; duration?: unknown };
  try { body = await request.json(); } catch { return jsonError("Invalid request body.", 400); }
  const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";
  const aspectRatio = body.aspect_ratio;
  const duration = body.duration;
  if (prompt.length < 12 || prompt.length > 1800) return jsonError("Prompt must be between 12 and 1,800 characters.", 400);
  if (!["9:16", "16:9", "1:1"].includes(String(aspectRatio))) return jsonError("Choose a supported aspect ratio.", 400);
  if (![5, 8, 10].includes(Number(duration))) return jsonError("Choose a supported video duration.", 400);

  try {
    const retryAfter = await rateLimit(request);
    if (retryAfter) return jsonError("You've reached the video generation limit for this network. Please try again later.", 429, retryAfter);
    const model = process.env.REPLICATE_VIDEO_MODEL!;
    if (!/^[a-z0-9_-]+\/[a-z0-9._-]+$/i.test(model)) return jsonError("The configured video model identifier is invalid.", 503);
    const response = await fetch(API_BASE + "/models/" + model + "/predictions", {
      method: "POST",
      headers: { ...headers(), Prefer: "wait=5" },
      body: JSON.stringify({ input: { prompt, aspect_ratio: aspectRatio, duration: Number(duration) } }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
    const data = await response.json();
    if (!response.ok) return jsonError("The configured video model rejected this request. Check its model-specific input settings.", response.status);
    return NextResponse.json({ id: data.id, status: data.status, output: data.output ?? null }, { status: 202, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    return jsonError(error instanceof Error ? error.message : "Video generation is temporarily unavailable.", 503);
  }
}
