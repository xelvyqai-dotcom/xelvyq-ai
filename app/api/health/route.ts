import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const claudeConfigured = Boolean(process.env.ANTHROPIC_API_KEY?.trim());
  const configuredModel = geminiConfigured
    ? process.env.GEMINI_MODEL || "gemini-3.8-flash"
    : process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";
  const modelConfigured = /^[a-zA-Z0-9._-]{3,80}$/.test(configuredModel);
  const aiConfigured = geminiConfigured || claudeConfigured;
  const ready = aiConfigured && modelConfigured;

  return NextResponse.json(
    {
      status: ready ? "ok" : "not_ready",
      aiConfigured,
      geminiConfigured,
      claudeConfigured,
      modelConfigured,
    },
    {
      status: ready ? 200 : 503,
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
