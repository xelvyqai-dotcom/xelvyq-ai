import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const maxDuration = 15;

// Keep status/result requests on the exact model route used by video generation.
const MODEL_QUEUE = "fal-ai/wan/v2.7/text-to-video";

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

export async function GET(request: NextRequest) {
  if (!isSameOrigin(request)) return error("Request origin could not be verified.", 403);
  const falKey = process.env.FAL_KEY;
  if (!falKey) return error("Video rendering is not activated yet.", 503);

  const requestId = request.nextUrl.searchParams.get("requestId") || "";
  if (!/^[0-9a-f-]{36}$/i.test(requestId)) return error("Invalid render reference.", 400);

  const headers = { Authorization: "Key " + falKey };
  try {
    const statusResponse = await fetch(
      "https://queue.fal.run/" + MODEL_QUEUE + "/requests/" + requestId + "/status",
      { headers, cache: "no-store", signal: AbortSignal.timeout(10_000) }
    );
    const statusData = await statusResponse.json().catch(() => ({})) as Record<string, unknown>;
    if (!statusResponse.ok) return error("Could not retrieve this render status.", statusResponse.status >= 500 ? 502 : statusResponse.status);

    const state = typeof statusData.status === "string" ? statusData.status : "IN_PROGRESS";
    if (state === "FAILED" || state === "CANCELLED") {
      return NextResponse.json({ status: "FAILED", error: "The video provider could not complete this render. Please revise the prompt and try again." }, { headers: { "Cache-Control": "no-store" } });
    }
    if (state !== "COMPLETED") {
      return NextResponse.json({
        status: state,
        queuePosition: typeof statusData.queue_position === "number" ? statusData.queue_position : null,
      }, { headers: { "Cache-Control": "no-store" } });
    }

    const resultResponse = await fetch(
      "https://queue.fal.run/" + MODEL_QUEUE + "/requests/" + requestId,
      { headers, cache: "no-store", signal: AbortSignal.timeout(10_000) }
    );
    const result = await resultResponse.json().catch(() => ({})) as {
      video?: { url?: string; content_type?: string; duration?: number };
      actual_prompt?: string;
      seed?: number;
    };
    if (!resultResponse.ok || !result.video?.url || !/^https:\/\/[^\s]+$/i.test(result.video.url)) {
      return error("The provider finished but did not return a usable video file.", 502);
    }
    return NextResponse.json({
      status: "COMPLETED",
      video: {
        url: result.video.url,
        contentType: result.video.content_type || "video/mp4",
        duration: result.video.duration || null,
      },
      actualPrompt: result.actual_prompt || null,
      seed: result.seed ?? null,
    }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return error("The provider status check failed. Please retry in a moment.", 502);
  }
}
