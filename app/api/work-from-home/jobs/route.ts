import { NextResponse } from "next/server";
import { createClient } from "../../../../lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("remote_jobs")
      .select("id,title,description,job_type,workplace,eligible_countries,currency,pay_min,pay_max,pay_frequency,payment_terms,application_url,published_at,remote_employers(company_name,website,country)")
      .eq("status", "published")
      .order("published_at", { ascending: false });
    if (error) {
      console.error("[remote-jobs] Listing query failed.", { code: error.code });
      return NextResponse.json({ jobs: [], unavailable: true }, { status: 503, headers: { "Cache-Control": "no-store" } });
    }
    return NextResponse.json({ jobs: data ?? [], unavailable: false }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ jobs: [], unavailable: true }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
