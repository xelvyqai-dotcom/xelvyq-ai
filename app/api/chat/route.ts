import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type ChatMessage = { role: "user" | "assistant"; content: string };

const MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];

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

    const contents = messages.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    }));

    const payload = JSON.stringify({
      system_instruction: {
        parts: [{ text: "You are XELVYQ AI, a capable general-purpose assistant. Give complete, useful answers like a high-quality conversational AI. Answer the full question, explain important points, and include examples or steps when helpful. Do not stop after a title, label, or one short phrase unless the user explicitly asks for a one-word answer. Use clear structure for complex topics, adapt length to the question, and be accurate and honest about uncertainty. Never claim to have performed actions you have not performed." }],
      },
      contents,
      generationConfig: {
        temperature: 0.5,
        maxOutputTokens: 2048,
        thinkingConfig: { thinkingLevel: "minimal" },
      },
    });

    let upstream: Response | undefined;
    let lastStatus = 503;

    // Try the alternate lightweight model if Google reports temporary capacity pressure.
    for (const model of MODELS) {
      for (let attempt = 0; attempt < 2; attempt++) {
        upstream = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: payload,
            signal: AbortSignal.timeout(40000),
          }
        );

        if (upstream.ok) break;
        lastStatus = upstream.status;

        // Retry only transient server-capacity errors. Quota/auth/request errors need correction, not retries.
        if (upstream.status !== 503) break;
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 700));
        }
      }

      if (upstream?.ok || lastStatus !== 503) break;
    }

    if (!upstream) {
      return NextResponse.json({ error: "The AI service could not be reached. Please try again." }, { status: 503 });
    }

    if (!upstream.ok) {
      const data = await upstream.json().catch(() => ({}));
      const message = lastStatus === 503
        ? "Google's AI service is temporarily overloaded on both fast models. Please try again in a little while."
        : data?.error?.message || "The AI provider returned an error.";
      return NextResponse.json(
        { error: message },
        { status: lastStatus === 429 ? 429 : lastStatus === 503 ? 503 : 502 }
      );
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
