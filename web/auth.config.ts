import type { NextAuthConfig } from "next-auth";

/**
 * Auth.js refuses to run without a secret. In development we fall back to a
 * fixed, clearly-insecure value so `npm run dev` works out of the box; in
 * production AUTH_SECRET must be set (deploy.sh generates one).
 */
const secret =
  process.env.AUTH_SECRET ||
  process.env.NEXTAUTH_SECRET ||
  (process.env.NODE_ENV !== "production" ? "careernorth-dev-only-insecure-secret-change-me" : undefined);

export const authConfig = {
  secret,
  pages: {
    signIn: "/login",
  },
  session: {
    strategy: "jwt",
    // Sign people out after a week of inactivity (Auth.js default is 30 days).
    maxAge: 7 * 24 * 60 * 60,
    updateAge: 24 * 60 * 60,
  },
  providers: [],
  trustHost: true,
} satisfies NextAuthConfig;
