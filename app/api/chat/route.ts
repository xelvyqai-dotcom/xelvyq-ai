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

    const model = process.env.GEMINI_MODEL || "gemini-3.8-flash";
    const contents = messages.map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    }));

    const payload = JSON.stringify({
      system_instruction: {
        parts: [{ text: "You are XELVYQ AI, a thoughtful, capable and clear AI assistant. Be accurate, helpful and honest about uncertainty. Never claim to have performed actions you have not performed. Structure answers for readability." }],
      },
      contents,
      generationConfig: { temperature: 0.7, maxOutputTokens: 2048 },
    });

    // Gemini can return 503 during temporary capacity spikes. Retry twice
    // with a short exponential delay before showing an error to the user.
    let upstream: Response | undefined;
    for (let attempt = 0; attempt < 3; attempt++) {
      upstream = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: payload,
          signal: AbortSignal.timeout(55000),
        }
      );

      if (upstream.status !== 503 || attempt === 2) break;
      await new Promise((resolve) => setTimeout(resolve, 1000 * (attempt + 1)));
    }

    if (!upstream) {
      return NextResponse.json({ error: "The AI service could not be reached. Please try again." }, { status: 503 });
    }

    const data = await upstream.json();
    if (!upstream.ok) {
      if (upstream.status === 503) {
        return NextResponse.json(
          { error: "Gemini is temporarily busy. Please wait a moment and try again." },
          { status: 503 }
        );
      }
      const message = data?.error?.message || "The AI provider returned an error.";
      return NextResponse.json({ error: message }, { status: upstream.status === 429 ? 429 : 502 });
    }

    const reply = data?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || "").join("").trim();
    if (!reply) return NextResponse.json({ error: "The AI provider returned an empty response. Please try again." }, { status: 502 });
    return NextResponse.json({ reply });
  } catch (error) {
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "The AI request timed out. Please try again."
      : "Unable to reach the AI service. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
