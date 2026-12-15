import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Public liveness endpoint: expose service health only, never provider names,
// model identifiers, or internal configuration details.
export async function GET() {
  const aiConfigured = Boolean(
    process.env.OPENAI_API_KEY?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.ANTHROPIC_API_KEY?.trim()
  );

  return NextResponse.json(
    { status: aiConfigured ? "ok" : "not_ready" },
    {
      status: aiConfigured ? 200 : 503,
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
