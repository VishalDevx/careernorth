import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import GitHub from "next-auth/providers/github";
import Linkedin from "next-auth/providers/linkedin";
import Credentials from "next-auth/providers/credentials";
import { authConfig } from "./auth.config";
import { isDbConfigured, getPrisma } from "./lib/db";
import { fakeVerify, verifyPassword, MAX_PASSWORD_LENGTH } from "./lib/password";
import { clientIp, rateLimit, resetRateLimit } from "./lib/rate-limit";
import { demoEnabled } from "./lib/flags";

function normalizeEmail(input: unknown): string {
  return String(input ?? "")
    .toLowerCase()
    .trim();
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    // Only register OAuth providers that have credentials, so a half-configured
    // provider can't send users into a broken sign-in flow.
    ...(process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET ? [Google] : []),
    ...(process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET ? [GitHub] : []),
    ...(process.env.AUTH_LINKEDIN_ID && process.env.AUTH_LINKEDIN_SECRET
      ? [
          Linkedin({
      profile(profile) {
        const email = String(profile.email ?? "").toLowerCase();
        return {
          id: String(profile.sub),
          name:
            profile.name ??
            ([profile.given_name, profile.family_name].filter(Boolean).join(" ") ||
            email.split("@")[0]),
          email,
          image: profile.picture || null,
        };
      },
    }),
        ]
      : []),
    Credentials({
      id: "credentials",
      name: "Username & password",
      credentials: {
        identifier: { label: "Username or email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const identifier = String(credentials?.identifier ?? "").toLowerCase().trim().slice(0, 254);
        const password = String(credentials?.password ?? "");
        if (!identifier || !password || password.length > MAX_PASSWORD_LENGTH || !isDbConfigured()) return null;
        // Brute-force guard: 8 tries per account and 30 per IP every 15 minutes.
        const ip = clientIp(request.headers);
        const perAccount = rateLimit(`login:id:${identifier}`, 8, 15 * 60_000);
        const perIp = rateLimit(`login:ip:${ip}`, 30, 15 * 60_000);
        if (!perAccount.ok || !perIp.ok) return null;
        try {
          const user = await getPrisma().user.findFirst({
            where: { OR: [{ email: identifier }, { username: identifier }] },
          });
          // Same work whether or not the account exists, so timing can't reveal it.
          if (!user?.passwordHash) return fakeVerify(password).then(() => null);
          const ok = await verifyPassword(password, user.passwordHash);
          if (!ok) return null;
          resetRateLimit(`login:id:${identifier}`);
          return {
            id: user.email,
            name: user.name ?? user.username ?? user.email.split("@")[0],
            email: user.email,
            image: user.image ?? null,
          };
        } catch {
          return null;
        }
      },
    }),
    ...(demoEnabled() ? [Credentials({
      id: "demo",
      name: "Demo account",
      credentials: {
        email: { label: "Email", type: "email", placeholder: "you@example.com" },
      },
      async authorize(credentials) {
        const email = normalizeEmail(credentials?.email);
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return null;
        return { id: `demo-${email}`, name: email.split("@")[0], email };
      },
    })] : []),
  ],
  callbacks: {
    // Only accept Google / LinkedIn accounts whose email the provider has verified:
    // accounts are keyed by email, so an unverified address could open someone else's workspace.
    signIn({ account, profile }) {
      if (account?.provider === "google" || account?.provider === "linkedin") {
        return (profile as { email_verified?: boolean | string } | undefined)?.email_verified === true ||
          (profile as { email_verified?: boolean | string } | undefined)?.email_verified === "true";
      }
      return true;
    },
    jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      if (session.user && token.uid) session.user.id = String(token.uid);
      return session;
    },
  },
});
