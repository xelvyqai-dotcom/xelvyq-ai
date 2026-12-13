import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const attempts = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 4;

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { "Cache-Control": "no-store" } });
}

function validOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  const expectedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim() || request.headers.get("host");
  if (!origin || !expectedHost) return false;
  try {
    const parsed = new URL(origin);
    return parsed.host.toLowerCase() === expectedHost.toLowerCase() && ["https:", "http:"].includes(parsed.protocol);
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest) {
  if (!validOrigin(request)) return fail("Request origin could not be verified. Refresh the page and try again.", 403);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const prior = attempts.get(ip);
  if (prior && prior.resetAt > now && prior.count >= MAX_ATTEMPTS) {
    return fail("Too many submissions from this connection. Please wait a few minutes and try again.", 429);
  }
  if (!prior || prior.resetAt <= now) attempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
  else attempts.set(ip, { count: prior.count + 1, resetAt: prior.resetAt });

  try {
    const body = await request.json().catch(() => null) as Record<string, unknown> | null;
    if (!body) return fail("Please complete the form and try again.", 400);
    if (typeof body.website === "string" && body.website.trim()) {
      return NextResponse.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
    }

    const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const location = typeof body.location === "string" ? body.location.trim() : "";
    const roleInterest = typeof body.roleInterest === "string" ? body.roleInterest : "";
    const experienceLevel = typeof body.experienceLevel === "string" ? body.experienceLevel : "";
    const availability = typeof body.availability === "string" ? body.availability : "";
    const message = typeof body.message === "string" ? body.message.trim() : "";
    const consent = body.consent === "true";

    const allowedRoles = ["Customer support", "Content & social media", "Design & creative", "Software & AI", "Research & data", "Operations", "Open to different areas"];
    const allowedExperience = ["Student / beginner", "Entry level", "1–3 years", "4–7 years", "8+ years"];
    const allowedAvailability = ["Full-time", "Part-time or flexible", "Freelance / project-based", "Internship"];

    if (fullName.length < 2 || fullName.length > 80) return fail("Enter a name between 2 and 80 characters.", 400);
    if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address.", 400);
    if (!location || location.length > 100) return fail("Enter your current city and country.", 400);
    if (!allowedRoles.includes(roleInterest) || !allowedExperience.includes(experienceLevel) || !allowedAvailability.includes(availability)) return fail("Please choose valid options for each required field.", 400);
    if (message.length > 1200) return fail("Your message must be 1,200 characters or fewer.", 400);
    if (!consent) return fail("Please confirm the consent statement before submitting.", 400);

    const supabase = await createClient();
    const { error } = await supabase.from("remote_work_interests").insert({
      full_name: fullName,
      email,
      location,
      role_interest: roleInterest,
      experience_level: experienceLevel,
      availability,
      message: message || null,
    });
    if (error) {
      console.error("[work-from-home] Interest submission could not be stored.", { code: error.code });
      return fail("The interest form is temporarily unavailable. Please try again later.", 503);
    }

    return NextResponse.json({ ok: true }, { status: 201, headers: { "Cache-Control": "no-store" } });
  } catch {
    return fail("We couldn't submit your details. Please try again later.", 500);
  }
}
