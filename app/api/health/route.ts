import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const apiKeyConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());
  const configuredModel = process.env.GEMINI_MODEL || "gemini-3.8-flash";
  const modelNameValid = /^[a-zA-Z0-9._-]{3,80}$/.test(configuredModel);

  const ready = apiKeyConfigured && modelNameValid;
  return NextResponse.json(
    {
      status: ready ? "ok" : "not_ready",
      aiConfigured: apiKeyConfigured,
      modelConfigured: modelNameValid,
    },
    {
      status: ready ? 200 : 503,
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}
