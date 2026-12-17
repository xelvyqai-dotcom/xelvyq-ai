import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const host = (request.headers.get("host") || "").split(":")[0].toLowerCase();
  const path = request.nextUrl.pathname;
  const effectivePath = host === "founder.xelvyqai.live" && path === "/" ? "/founder/portal" : path;

  // The founder portal has its own hostname and entry point. Keep it off the
  // public customer site's navigation and rewrite only its root URL.
  if (host === "founder.xelvyqai.live" && path === "/") {
    response = NextResponse.rewrite(new URL("/founder/portal", request.url));
  }

  const isFounderRoute = effectivePath === "/founder/portal" || effectivePath.startsWith("/founder/portal/");
  const isFounderMfaRoute = effectivePath === "/founder/mfa";
  const isFounderProtectedRoute = isFounderRoute || isFounderMfaRoute;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    if (isFounderProtectedRoute) return applySecurityHeaders(new NextResponse("Not Found", { status: 404 }), true);
    return applySecurityHeaders(response, false);
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet: { name: string; value: string; options: any }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();

  // Enforce the founder allowlist centrally for every private portal route.
  // Unknown or unauthorized accounts receive a 404 rather than a portal hint.
  if (isFounderProtectedRoute) {
    if (!user) {
      return applySecurityHeaders(NextResponse.redirect(new URL("/founder/sign-in", request.url)), true);
    }
    const allowedEmails = (process.env.XELVYQ_ADMIN_EMAILS || "")
      .split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
    const email = user.email?.trim().toLowerCase() || "";
    if (!user.email_confirmed_at || !allowedEmails.includes(email)) {
      return applySecurityHeaders(new NextResponse("Not Found", { status: 404 }), true);
    }

    // The MFA setup page is itself restricted to the confirmed founder account,
    // but it must remain reachable before AAL2 has been established.
    // Require verified TOTP + AAL2 for every actual portal page; fail closed.
    if (isFounderRoute) {
    const [{ data: factors, error: factorsError }, { data: assurance, error: assuranceError }] =
      await Promise.all([
        supabase.auth.mfa.listFactors(),
        supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
      ]);
    if (factorsError || assuranceError) {
      return applySecurityHeaders(new NextResponse("Founder security verification unavailable", { status: 503 }), true);
    }
    const hasVerifiedTotp = (factors?.totp || []).some((factor) => factor.status === "verified");
    if (!hasVerifiedTotp || assurance?.currentLevel !== "aal2") {
      const mfaUrl = new URL("/founder/mfa", request.url);
      mfaUrl.searchParams.set("next", path);
      if (!hasVerifiedTotp) mfaUrl.searchParams.set("setup", "1");
      return applySecurityHeaders(NextResponse.redirect(mfaUrl), true);
    }
    }
  }

  if (user?.app_metadata?.account_status === "deactivated" && path !== "/account/reactivate" && path !== "/api/account" && path !== "/auth/callback" && path !== "/login") {
    return applySecurityHeaders(NextResponse.redirect(new URL("/account/reactivate", request.url)), isFounderProtectedRoute);
  }
  return applySecurityHeaders(response, isFounderProtectedRoute);
}

function applySecurityHeaders(response: NextResponse, privateRoute: boolean) {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", privateRoute ? "camera=(), microphone=(), geolocation=()" : "geolocation=()");
  response.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains; preload");
  if (privateRoute) {
    response.headers.set("Cache-Control", "private, no-store, max-age=0, must-revalidate");
    response.headers.set("Pragma", "no-cache");
    response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
