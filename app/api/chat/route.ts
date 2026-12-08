import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type ChatMessage = { role: "user" | "assistant"; content: string };

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "AI is not connected yet. Add GEMINI_API_KEY in your deployment environment to activate chat." },
        { status: 503 }
      );
    }

    const body = await request.json();
    const messages = body.messages as ChatMessage[];
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 40) {
      return NextResponse.json({ error: "Please send a valid conversation." }, { status: 400 });
    }
    if (messages.some((m) => !["user", "assistant"].includes(m.role) || typeof m.content !== "string" || m.content.length > 12000)) {
      return NextResponse.json({ error: "One or more messages are invalid or too long." }, { status: 400 });
    }

    // Flash-Lite is Google's lower-latency model for lightweight interactive tasks.
    // Keep this independent of the old GEMINI_MODEL setting in Vercel.
    const model = "gemini-3.1-flash-lite";
    const contents = messages.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    }));

    const payload = JSON.stringify({
      system_instruction: {
        parts: [{ text: "You are XELVYQ AI, a thoughtful, capable and clear AI assistant. Be accurate, helpful and honest about uncertainty. Never claim to have performed actions you have not performed. Answer directly and concisely unless detail is requested." }],
      },
      contents,
      generationConfig: {
        temperature: 0.5,
        maxOutputTokens: 512,
        thinkingConfig: { thinkingLevel: "minimal" },
      },
    });

    let upstream: Response | undefined;
    for (let attempt = 0; attempt < 2; attempt++) {
      upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          signal: AbortSignal.timeout(55000),
        }
      );
      if (upstream.ok || upstream.status !== 503 || attempt === 1) break;
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    if (!upstream) {
      return NextResponse.json({ error: "The AI service could not be reached. Please try again." }, { status: 503 });
    }
    if (!upstream.ok) {
      const data = await upstream.json().catch(() => ({}));
      const message = upstream.status === 503
        ? "Gemini is temporarily busy. Please try again shortly."
        : data?.error?.message || "The AI provider returned an error.";
      return NextResponse.json({ error: message }, { status: upstream.status === 429 ? 429 : upstream.status === 503 ? 503 : 502 });
    }

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "The AI request timed out. Please try again."
      : "Unable to reach the AI service. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
