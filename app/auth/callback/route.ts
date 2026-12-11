import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";

function safeNext(value: string | null) {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/pricing";
}

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const destination = new URL(safeNext(url.searchParams.get("next")), url.origin);
  const response = NextResponse.redirect(destination);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    destination.searchParams.set("auth", "config-error");
    return NextResponse.redirect(destination);
  }

  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value, options }) => {
          request.cookies.set(name, value);
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const rawType = url.searchParams.get("type");
  let error: { message: string } | null = null;

  if (code) {
    const result = await supabase.auth.exchangeCodeForSession(code);
    error = result.error;
  } else if (tokenHash && rawType && ["signup", "email", "magiclink", "recovery", "invite", "email_change"].includes(rawType)) {
    const result = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: rawType as EmailOtpType,
    });
    error = result.error;
  } else {
    error = { message: "The verification link is incomplete or expired." };
  }

  if (error) {
    const failed = new URL("/pricing", url.origin);
    failed.searchParams.set("auth", "failed");
    return NextResponse.redirect(failed);
  }

  destination.searchParams.set("auth", "verified");
  return NextResponse.redirect(destination, { headers: response.headers });
}
