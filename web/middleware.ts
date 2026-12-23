import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/**
 * Cross-site request forgery guard for our own API: a state-changing request
 * must come from this site. Browsers always send Origin on cross-site POSTs,
 * so a page on another domain can't make a signed-in user's browser write to
 * their workspace or spend their AI quota. Auth.js routes keep their own CSRF
 * token check.
 */
function crossSite(req: Request): boolean {
  const origin = req.headers.get("origin");
  if (!origin) return false;
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  try {
    return new URL(origin).host !== host;
  } catch {
    return true;
  }
}

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isAuthed = !!req.auth;

  if (pathname.startsWith("/api/")) {
    if (!SAFE_METHODS.has(req.method) && (!pathname.startsWith("/api/auth/") || pathname === "/api/auth/register") && crossSite(req)) {
      return NextResponse.json({ error: "Cross-site request blocked." }, { status: 403 });
    }
    return NextResponse.next();
  }

  if (isAuthed && (pathname.startsWith("/login") || pathname.startsWith("/signup"))) {
    return NextResponse.redirect(new URL("/app", req.nextUrl));
  }
  if (!isAuthed && pathname.startsWith("/app")) {
    const url = new URL("/login", req.nextUrl);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/app/:path*", "/login", "/signup", "/api/:path*"],
};
