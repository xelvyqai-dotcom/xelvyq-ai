import { NextRequest, NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to request employer verification." }, { status: 401 });

  try {
    const body = await request.json() as Record<string, unknown>;
    const companyName = typeof body.companyName === "string" ? body.companyName.trim() : "";
    const website = typeof body.website === "string" ? body.website.trim() : "";
    const contactEmail = typeof body.contactEmail === "string" ? body.contactEmail.trim().toLowerCase() : "";
    const country = typeof body.country === "string" ? body.country.trim() : "";
    const registrationReference = typeof body.registrationReference === "string" ? body.registrationReference.trim() : "";
    const businessDescription = typeof body.businessDescription === "string" ? body.businessDescription.trim() : "";
    if (companyName.length < 2 || companyName.length > 120 || country.length < 2 || country.length > 80 ||
      registrationReference.length < 2 || registrationReference.length > 120 ||
      businessDescription.length < 20 || businessDescription.length > 1200 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail) || contactEmail.length > 254) {
      return NextResponse.json({ error: "Please complete all employer details with valid information." }, { status: 400 });
    }
    let parsedWebsite: URL;
    try { parsedWebsite = new URL(website); } catch { return NextResponse.json({ error: "Enter a valid company website." }, { status: 400 }); }
    if (!["https:", "http:"].includes(parsedWebsite.protocol) || website.length > 300) {
      return NextResponse.json({ error: "Enter a valid company website." }, { status: 400 });
    }
    const { error } = await supabase.from("remote_employer_requests").insert({
      owner_id: user.id, company_name: companyName, website, contact_email: contactEmail,
      country, registration_reference: registrationReference, business_description: businessDescription,
    });
    if (error) {
      console.error("[remote-employers] Verification request failed.", { code: error.code });
      return NextResponse.json({ error: "We couldn't submit the verification request. Please try again later." }, { status: 503 });
    }
    return NextResponse.json({ ok: true, message: "Your employer verification request has been received. It must be reviewed before any job can be published." }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "We couldn't submit the request. Please try again." }, { status: 400 });
  }
}
