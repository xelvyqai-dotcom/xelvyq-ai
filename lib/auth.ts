import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID?.trim() || "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET?.trim() || "",
    }),
  ],
  secret: process.env.NEXTAUTH_SECRET?.trim(),
  useSecureCookies: true,
  // Use NextAuth's secure, host-only OAuth cookies. Production auth is pinned
  // to the canonical www host so state/PKCE cookies cannot collide across hosts.
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
};
