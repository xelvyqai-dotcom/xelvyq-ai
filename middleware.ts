import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({ request });
  const host = (request.headers.get("host") || "").split(":")[0].toLowerCase();
  const path = request.nextUrl.pathname;
  const effectivePath = host === "founder.xelvyqai.live" && path === "/" ? "/founder/portal" : path;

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

  if (isFounderProtectedRoute) {
    if (!user) {
      return applySecurityHeaders(NextResponse.redirect(new URL("/founder/sign-in", request.url)), true);
    }
    const allowedEmails = (process.env.XELVYQ_ADMIN_EMAILS || "")
      .split(",").map((value) => value.trim().toLowerCase()).filter(Boolean);
    const email = user.email?.trim().toLowerCase() || "";
    if (!user.email_confirmed_at || !allowedEmails.includes(email)) {
      // Explicitly deny the request at the server edge. Do not reveal which
      // account/email is authorized or render any private founder content.
      await recordSecurityEvent("founder_route_access_denied", "warning", "An unauthorized request to a restricted founder route was blocked.", path);
      return applySecurityHeaders(createTrespassResponse(), true);
    }

    // MFA setup is restricted to the authorized founder account, but must be
    // reachable before AAL2 has been established.
    if (isFounderRoute) {
      const [{ data: factors, error: factorsError }, { data: assurance, error: assuranceError }] =
        await Promise.all([
          supabase.auth.mfa.listFactors(),
          supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
        ]);
      if (factorsError || assuranceError) {
        await recordSecurityEvent("founder_mfa_verification_unavailable", "warning", "Founder MFA verification could not be completed.", path);
        return applySecurityHeaders(new NextResponse("Founder security verification unavailable", { status: 503 }), true);
      }
      const hasVerifiedTotp = (factors?.totp || []).some((factor) => factor.status === "verified");
      if (!hasVerifiedTotp || assurance?.currentLevel !== "aal2") {
        await recordSecurityEvent("founder_mfa_required", "warning", "A founder route request was redirected because MFA was not satisfied.", path);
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

async function recordSecurityEvent(eventType: string, severity: "warning" | "high" | "critical", summary: string, path: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return;
  try {
    await fetch(url + "/rest/v1/security_events", {
      method: "POST",
      headers: { apikey: serviceKey, Authorization: "Bearer " + serviceKey, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ source: "vercel-middleware", event_type: eventType, severity, summary, path: path.slice(0, 240), occurred_at: new Date().toISOString(), metadata: {} }),
      cache: "no-store",
    });
  } catch {
    // Telemetry must never prevent the original access-control decision.
  }
}
function createTrespassResponse() {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>403 · Restricted Area | XELVYQ AI</title><style>*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(circle at 50% 0,#421515 0,#100b10 48%,#07070a 100%);color:#fff;font-family:Arial,sans-serif}.panel{width:min(100%,820px);padding:clamp(28px,6vw,64px);text-align:center;border:2px solid #ef4444;border-radius:24px;background:#150e13;box-shadow:0 24px 90px #0009,0 0 45px #ef444422}.symbol{font-size:64px;color:#f87171}h1{font-size:clamp(32px,7vw,58px);line-height:1.05;margin:16px 0;color:#fff}h2{font-size:clamp(17px,3vw,24px);color:#fca5a5;letter-spacing:.08em}p{font-size:16px;line-height:1.8;color:#e5e7eb}.alert{color:#fecaca;font-weight:800}.code{margin-top:28px;color:#a1a1aa;font-size:12px;letter-spacing:.14em}</style></head><body><main class="panel" role="alert" aria-labelledby="warning"><div class="symbol" aria-hidden="true">⚠</div><h1 id="warning">ACCESS DENIED</h1><h2>UNAUTHORIZED ACCESS / TRESPASSING NOTICE</h2><p class="alert">This area is private, restricted, and reserved exclusively for the verified XELVYQ AI founder.</p><p>Your request has been blocked by the server. You are not authorized to view, access, copy, or attempt to enter this protected company area. Do not attempt to bypass these restrictions.</p><p>If you believe this is an error, close this page and use the official support channel. No founder information has been displayed.</p><div class="code">HTTP 403 · PRIVATE FOUNDER AREA · XELVYQ AI</div></main></body></html>`;
  return new NextResponse(html, {
    status: 403,
    headers: { "Content-Type": "text/html; charset=utf-8", "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'" },
  });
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
