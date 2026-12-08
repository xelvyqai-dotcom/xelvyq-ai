import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

type ChatMessage = { role: "user" | "assistant"; content: string };
const PRIMARY_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";
const MODELS = [...new Set([PRIMARY_MODEL, "gemini-3.1-flash-lite", "gemini-3.5-flash-lite"])];
const MAX_FILE_BYTES = 3 * 1024 * 1024;
const MAX_TOTAL_BYTES = 4 * 1024 * 1024;
const MAX_FILES = 4;

function mimeFor(file: File) {
  if (file.type && file.type.toLowerCase() !== "text/markdown") return file.type.toLowerCase();
  const extension = file.name.split(".").pop()?.toLowerCase();
  const types: Record<string, string> = {
    pdf: "application/pdf", txt: "text/plain", md: "text/plain",
    csv: "text/plain", json: "text/plain", jpg: "image/jpeg",
    jpeg: "image/jpeg", png: "image/png", webp: "image/webp",
    heic: "image/heic", heif: "image/heif",
  };
  return extension ? types[extension] || "" : "";
}

function isTransientStatus(status: number) {
  return status === 408 || status === 429 || status === 500 || status === 502 || status === 503 || status === 504;
}

export async function POST(request: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "AI is not connected yet. Add GEMINI_API_KEY in your deployment environment to activate chat." },
        { status: 503 }
      );
    }

    const formData = await request.formData();
    const rawMessages = formData.get("messages");
    if (typeof rawMessages !== "string") {
      return NextResponse.json({ error: "Please send a valid conversation." }, { status: 400 });
    }

    let messages: ChatMessage[];
    try {
      messages = JSON.parse(rawMessages);
    } catch {
      return NextResponse.json({ error: "The conversation format is invalid." }, { status: 400 });
    }
    if (!Array.isArray(messages) || messages.length === 0 || messages.length > 40) {
      return NextResponse.json({ error: "Please send a valid conversation." }, { status: 400 });
    }
    if (messages.some((m) => !m || !["user", "assistant"].includes(m.role) || typeof m.content !== "string" || m.content.length > 12000)) {
      return NextResponse.json({ error: "One or more messages are invalid or too long." }, { status: 400 });
    }

    const files = formData.getAll("files").filter((entry): entry is File => entry instanceof File && entry.size > 0);
    if (files.length > MAX_FILES) {
      return NextResponse.json({ error: "Please attach up to 4 files at a time." }, { status: 400 });
    }
    const totalBytes = files.reduce((sum, file) => sum + file.size, 0);
    if (files.some((file) => file.size > MAX_FILE_BYTES) || totalBytes > MAX_TOTAL_BYTES) {
      return NextResponse.json({ error: "Attachments are limited to 3 MB each and 4 MB total. Please choose smaller files." }, { status: 413 });
    }

    const preparedFiles = await Promise.all(files.map(async (file) => {
      const mimeType = mimeFor(file);
      const allowed = ["image/png", "image/jpeg", "image/webp", "image/heic", "image/heif", "application/pdf", "text/plain", "text/csv", "application/json"];
      if (!allowed.includes(mimeType)) throw new Error("Unsupported file type. Upload an image, PDF, TXT, MD, CSV or JSON file.");
      const bytes = Buffer.from(await file.arrayBuffer());
      if (mimeType.startsWith("text/") || mimeType === "application/json") {
        return { text: `\n\n[Attached text file: ${file.name}]\n${bytes.toString("utf8").slice(0, 100000)}` };
      }
      return { inlineData: { mimeType, data: bytes.toString("base64") } };
    }));

    const contents = messages.map((message, index) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [
        { text: message.content },
        ...(index === messages.length - 1 ? preparedFiles : []),
      ],
    }));

    const payload = JSON.stringify({
      system_instruction: {
        parts: [{ text: "You are XELVYQ AI, a capable general-purpose assistant. Give complete, useful answers like a high-quality conversational AI. Answer the full question, explain important points, and include examples or steps when helpful. Do not stop after a title, label, or one short phrase unless the user explicitly asks for a one-word answer. Use clear structure for complex topics, adapt length to the question, and be accurate and honest about uncertainty. When files, images or scanned pages are attached, inspect their contents carefully and answer the user's question about them. If text is unclear or unreadable, say so rather than guessing. Never claim to have performed actions you have not performed." }],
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
    let lastProviderMessage = "";
    let networkFailed = false;

    for (const model of MODELS) {
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/${model}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey)}`,
            {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: payload,
              signal: AbortSignal.timeout(40000),
            }
          );

          if (response.ok) {
            upstream = response;
            break;
          }

          lastStatus = response.status;
          const errorData = await response.json().catch(() => ({}));
          lastProviderMessage = errorData?.error?.message || "";
          networkFailed = false;

          // A quota/overload response should fall through to the next model.
          // Retry one time only for temporary server-side failures.
          if (response.status === 429 || response.status === 404 || !isTransientStatus(response.status)) break;
          if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 500));
        } catch (error) {
          networkFailed = true;
          lastProviderMessage = error instanceof Error ? error.message : "Network request failed";
          if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, 300));
        }
      }
      if (upstream) break;
    }

    if (!upstream) {
      if (lastStatus === 429) {
        return NextResponse.json({ error: "The AI provider's request quota is temporarily exhausted. The backup model was also unavailable. Please try again shortly." }, { status: 429 });
      }
      if (lastStatus === 401 || lastStatus === 403) {
        return NextResponse.json({ error: "The AI provider rejected the API key or project permissions. Check the Gemini API key configuration in Vercel." }, { status: 502 });
      }
      if (lastStatus === 404) {
        return NextResponse.json({ error: "The configured Gemini model was not found. Check GEMINI_MODEL in Vercel, or remove it to use the built-in fallback models." }, { status: 502 });
      }
      if (networkFailed && lastStatus === 503) {
        return NextResponse.json({ error: "The AI service could not be reached after retrying. Please try again." }, { status: 503 });
      }
      const message = lastProviderMessage && !isTransientStatus(lastStatus)
        ? lastProviderMessage
        : "Google's AI service is temporarily unavailable on the available models. Please try again shortly.";
      return NextResponse.json({ error: message }, { status: lastStatus === 429 ? 429 : 503 });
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
    if (error instanceof Error && error.message.startsWith("Unsupported file type")) {
      return NextResponse.json({ error: error.message }, { status: 415 });
    }
    const message = error instanceof Error && error.name === "TimeoutError"
      ? "The AI request timed out. Please try again."
      : "Unable to reach the AI service. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
