import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

async function signedIn() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  return { supabase, user: error ? null : user };
}

export async function GET() {
  try {
    const { supabase, user } = await signedIn();
    if (!user) return fail("Sign in to sync conversations across devices.", 401);
    const { data, error } = await supabase.from("conversations")
      .select("id,title,messages,created_at,updated_at")
      .eq("user_id", user.id).order("updated_at", { ascending: false }).limit(100);
    if (error) return fail("Conversation storage is not ready. Apply the XELVYQ conversations migration in Supabase.", 503);
    return NextResponse.json({ conversations: data }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Conversation history is temporarily unavailable.", 503);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { supabase, user } = await signedIn();
    if (!user) return fail("Sign in to save conversations securely.", 401);
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (!body || typeof body.id !== "string" || !/^[0-9a-f-]{36}$/i.test(body.id)) return fail("Invalid conversation ID.", 400);
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
    const messages = body.messages;
    if (!title || !Array.isArray(messages) || messages.length > 200) return fail("Invalid conversation content.", 400);
    const valid = messages.every((item) => item && typeof item === "object" &&
      ["user", "assistant"].includes((item as Record<string, unknown>).role as string) &&
      typeof (item as Record<string, unknown>).content === "string" &&
      ((item as Record<string, unknown>).content as string).length <= 20000);
    if (!valid || JSON.stringify(messages).length > 500_000) return fail("Conversation is too large or contains invalid messages.", 413);
    const { error } = await supabase.from("conversations").upsert({
      id: body.id, user_id: user.id, title, messages, updated_at: new Date().toISOString()
    }, { onConflict: "id" });
    if (error) return fail("Could not save this conversation. Please try again.", 503);
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Conversation save failed.", 500);
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { supabase, user } = await signedIn();
    if (!user) return fail("Sign in to manage saved conversations.", 401);
    const id = request.nextUrl.searchParams.get("id");
    let query = supabase.from("conversations").delete().eq("user_id", user.id);
    if (id && id !== "all") {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return fail("Invalid conversation ID.", 400);
      query = query.eq("id", id);
    }
    const { error } = await query;
    if (error) return fail("Could not delete saved conversations.", 503);
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("Conversation deletion failed.", 500);
  }
}
