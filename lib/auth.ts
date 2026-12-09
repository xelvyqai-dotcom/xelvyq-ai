import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

// The apex domain redirects to www in Vercel. OAuth starts on one host and
// Google's callback can arrive on the other, so share only the short-lived
// OAuth transaction cookies across our own domain. Keep the CSRF cookie at
// its default host-only __Host- scope.
const authCookieDomain =
  process.env.VERCEL_ENV === "production" ? ".xelvyqai.live" : undefined;

const sharedOAuthCookie = {
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
  secure: true,
  ...(authCookieDomain ? { domain: authCookieDomain } : {}),
};

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET,
  useSecureCookies: true,
  cookies: {
    state: {
      name: "__Secure-next-auth.state",
      options: { ...sharedOAuthCookie, maxAge: 15 * 60 },
    },
    pkceCodeVerifier: {
      name: "__Secure-next-auth.pkce.code_verifier",
      options: { ...sharedOAuthCookie, maxAge: 15 * 60 },
    },
    nonce: {
      name: "__Secure-next-auth.nonce",
      options: { ...sharedOAuthCookie, maxAge: 15 * 60 },
    },
    callbackUrl: {
      name: "__Secure-next-auth.callback-url",
      options: sharedOAuthCookie,
    },
  },
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
};
