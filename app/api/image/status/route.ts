import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 15;
const QUEUE = "fal-ai/flux/schnell";
function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}
function sameOrigin(request: NextRequest) {
  const source = request.headers.get("origin") || request.headers.get("referer");
  if (!source) return false;
  try { return new URL(source).origin === request.nextUrl.origin; } catch { return false; }
}
export async function GET(request: NextRequest) {
  if (!sameOrigin(request)) return fail("Request origin could not be verified.", 403);
  const key = process.env.FAL_KEY;
  if (!key) return fail("Image generation is not activated.", 503);
  const id = request.nextUrl.searchParams.get("requestId") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return fail("Invalid image job reference.", 400);
  const headers = { Authorization: "Key " + key };
  try {
    const statusResponse = await fetch("https://queue.fal.run/" + QUEUE + "/requests/" + id + "/status", { headers, cache: "no-store", signal: AbortSignal.timeout(10000) });
    const status = await statusResponse.json().catch(() => ({})) as Record<string, unknown>;
    if (!statusResponse.ok) return fail("Could not retrieve image status.", statusResponse.status >= 500 ? 502 : statusResponse.status);
    const state = typeof status.status === "string" ? status.status : "IN_PROGRESS";
    if (state !== "COMPLETED") {
      if (state === "FAILED") return fail("The image provider could not complete this image.", 502);
      return NextResponse.json({ status: state, queuePosition: typeof status.queue_position === "number" ? status.queue_position : null }, { headers: { "Cache-Control": "no-store" } });
    }
    const resultResponse = await fetch("https://queue.fal.run/" + QUEUE + "/requests/" + id, { headers, cache: "no-store", signal: AbortSignal.timeout(10000) });
    const result = await resultResponse.json().catch(() => ({})) as { images?: { url?: string; content_type?: string; width?: number; height?: number }[]; prompt?: string; seed?: number };
    const url = result.images?.[0]?.url;
    if (!resultResponse.ok || !url || !/^https:\/\/[^\s]+$/i.test(url)) return fail("The provider finished but returned no usable image.", 502);
    return NextResponse.json({ status: "COMPLETED", image: { url, contentType: result.images?.[0]?.content_type || "image/png", width: result.images?.[0]?.width || null, height: result.images?.[0]?.height || null }, prompt: result.prompt || null, seed: result.seed ?? null }, { headers: { "Cache-Control": "no-store" } });
  } catch { return fail("The image status check failed. Please retry.", 502); }
}
