import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in before applying." }, { status: 401 });

  try {
    const body = await request.json() as Record<string, unknown>;
    const jobId = typeof body.jobId === "string" ? body.jobId : "";
    const coverNote = typeof body.coverNote === "string" ? body.coverNote.trim() : "";
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(jobId) ||
      coverNote.length < 20 || coverNote.length > 2000) {
      return NextResponse.json({ error: "Add a short introduction of 20–2,000 characters." }, { status: 400 });
    }
    const { error } = await supabase.from("remote_job_applications").insert({
      job_id: jobId, applicant_id: user.id, cover_note: coverNote,
    });
    if (error) {
      if (error.code === "23505") return NextResponse.json({ error: "You have already applied for this role." }, { status: 409 });
      console.error("[remote-applications] Application failed.", { code: error.code });
      return NextResponse.json({ error: "This application could not be submitted. Check that the job is still open." }, { status: 503 });
    }
    return NextResponse.json({ ok: true, message: "Application submitted." }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We couldn't submit your application. Please try again." }, { status: 400 });
  }
}
