import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return fail("Sign in to view your saved projects.", 401);
    const id = request.nextUrl.searchParams.get("id");
    const baseQuery = supabase.from("projects")
      .select("id,title,kind,content,created_at,updated_at")
      .eq("user_id", user.id);
    if (id) {
      if (!/^[0-9a-f-]{36}$/i.test(id)) return fail("A valid project ID is required.", 400);
      const { data, error } = await baseQuery.eq("id", id).single();
      if (error || !data) return fail("This saved project could not be found.", 404);
      return NextResponse.json({ project: data }, { headers: { "Cache-Control": "no-store" } });
    }
    const { data, error } = await baseQuery.order("updated_at", { ascending: false }).limit(100);
    if (error) return fail("Project library is not ready. Apply the XELVYQ project migration in Supabase.", 503);
    return NextResponse.json({ projects: data }, { headers: { "Cache-Control": "no-store" } });
  } catch { return fail("Project library is temporarily unavailable.", 503); }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return fail("Sign in before saving a project.", 401);
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (!body) return fail("Invalid project data.", 400);
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
    const kind = body.kind;
    const content = body.content;
    if (!title || !["director", "video", "image", "film-edit"].includes(String(kind))) return fail("A title and valid project type are required.", 400);
    const serialized = JSON.stringify(content);
    if (!serialized || serialized.length > 200_000) return fail("Project content is too large (200 KB maximum).", 413);
    const { data, error } = await supabase.from("projects").insert({ user_id: user.id, title, kind, content })
      .select("id,title,kind,created_at,updated_at").single();
    if (error) return fail("Could not save this project. Check that the Supabase migration has been applied.", 503);
    return NextResponse.json({ project: data }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch { return fail("Project save failed.", 500); }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) return fail("Sign in to manage your projects.", 401);
    const id = request.nextUrl.searchParams.get("id");
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) return fail("A valid project ID is required.", 400);
    const { error } = await supabase.from("projects").delete().eq("id", id).eq("user_id", user.id);
    if (error) return fail("Could not delete this project.", 503);
    return NextResponse.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
  } catch { return fail("Project deletion failed.", 500); }
}
