import { NextRequest, NextResponse } from "next/server";
import { createHash } from "node:crypto";

export const runtime = "nodejs";
export const maxDuration = 15;

const MODEL = "fal-ai/wan/v2.7/text-to-video";
const RATE_WINDOW_MS = 24 * 60 * 60 * 1000;
const DAILY_LIMIT = 3;
const RATE_LIMIT_SCRIPT = [
  "local count = redis.call('INCR', KEYS[1])",
  "if count == 1 then redis.call('PEXPIRE', KEYS[1], ARGV[1]) end",
  "local ttl = redis.call('PTTL', KEYS[1])",
  "if count > tonumber(ARGV[2]) then return {0, ttl, count} end",
  "return {1, ttl, count}",
].join("\n");

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

function isSameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const source = origin || referer;
  if (!source) return false;
  try {
    return new URL(source).origin === request.nextUrl.origin;
  } catch {
    return false;
  }
}

async function enforceDailyLimit(request: NextRequest) {
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!redisUrl || !redisToken) {
    throw new Error("Video rendering is paused until shared usage protection is configured.");
  }

  const ip = request.headers.get("x-real-ip") ||
    request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim();
  if (!ip || ip.length > 64) {
    throw new Error("Could not verify this request. Please retry from the XELVYQ AI website.");
  }

  const digest = createHash("sha256").update(ip).digest("hex");
  const key = "xelvyq:video-daily:" + digest;
  const response = await fetch(redisUrl, {
    method: "POST",
    headers: {
      Authorization: "Bearer " + redisToken,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([
      "EVAL", RATE_LIMIT_SCRIPT, "1", key,
      String(RATE_WINDOW_MS), String(DAILY_LIMIT),
    ]),
    cache: "no-store",
    signal: AbortSignal.timeout(2500),
  });
  if (!response.ok) throw new Error("Video usage protection is temporarily unavailable.");
  const payload = await response.json() as { result?: unknown; error?: string };
  if (payload.error || !Array.isArray(payload.result) || payload.result.length < 2) {
    throw new Error("Video usage protection returned an invalid response.");
  }
  const [allowed, ttl] = payload.result.map(Number);
  return allowed === 1 ? null : Math.max(1, Math.ceil(ttl / 1000));
}

export async function POST(request: NextRequest) {
  if (!isSameOrigin(request)) return error("Request origin could not be verified.", 403);

  const falKey = process.env.FAL_KEY;
  if (!falKey) return error("Video rendering is not activated yet. The provider API key must be added by the site owner.", 503);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return error("Please provide a valid video brief.", 400);
  }
  if (!body || typeof body !== "object") return error("Please provide a valid video brief.", 400);

  const input = body as Record<string, unknown>;
  const prompt = typeof input.prompt === "string" ? input.prompt.trim() : "";
  const aspectRatio = input.aspectRatio;
  const duration = Number(input.duration);
  const resolution = input.resolution;

  if (prompt.length < 10 || prompt.length > 5000) {
    return error("Your video prompt must be between 10 and 5,000 characters.", 400);
  }
  if (!["16:9", "9:16", "1:1"].includes(String(aspectRatio))) {
    return error("Choose a supported aspect ratio.", 400);
  }
  if (!Number.isInteger(duration) || duration < 2 || duration > 15) {
    return error("Choose a clip length between 2 and 15 seconds.", 400);
  }
  if (!["720p", "1080p"].includes(String(resolution))) {
    return error("Choose 720p or 1080p output.", 400);
  }

  try {
    const retryAfter = await enforceDailyLimit(request);
    if (retryAfter) {
      return NextResponse.json(
        { error: "Daily video render limit reached. Please try again after the limit resets." },
        { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } }
      );
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : "Video usage protection is unavailable.";
    const status = message.includes("paused") || message.includes("unavailable") ? 503 : 403;
    return error(message, status);
  }

  try {
    const response = await fetch("https://queue.fal.run/" + MODEL, {
      method: "POST",
      headers: {
        Authorization: "Key " + falKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt,
        aspect_ratio: aspectRatio,
        resolution,
        duration,
        enable_prompt_expansion: true,
        enable_safety_checker: true,
        negative_prompt: "watermark, subtitles, captions, distorted anatomy, extra limbs, flicker, low resolution, compression artifacts, inconsistent objects",
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(12_000),
    });
    const data = await response.json().catch(() => ({})) as Record<string, unknown>;
    if (!response.ok) {
      return error(
        typeof data.detail === "string" ? data.detail : "The video provider could not accept this render. Please try again.",
        response.status >= 500 ? 502 : response.status
      );
    }
    if (typeof data.request_id !== "string" || !/^[0-9a-f-]{36}$/i.test(data.request_id)) {
      return error("The video provider returned an invalid job reference.", 502);
    }
    return NextResponse.json({
      requestId: data.request_id,
      status: "IN_QUEUE",
      queuePosition: typeof data.queue_position === "number" ? data.queue_position : null,
      model: "Wan 2.7",
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return error("Could not connect to the video provider. No render was confirmed; please retry.", 502);
  }
}
