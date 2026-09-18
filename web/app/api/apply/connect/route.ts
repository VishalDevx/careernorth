import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { launchProfile } from "@/lib/apply/launch";

export const dynamic = "force-dynamic";

const LOGIN_URLS: Record<string, string> = {
  linkedin: "https://www.linkedin.com/login",
  naukri: "https://www.naukri.com/nlogin/login",
  indeed: "https://secure.indeed.com/auth",
  cutshort: "https://cutshort.io/login",
  wellfound: "https://wellfound.com/users/sign_in",
  instahyre: "https://www.instahyre.com/login/",
  ycombinator: "https://www.workatastartup.com/login",
  remoteok: "https://remoteok.com/login",
  flexjobs: "https://www.flexjobs.com/login",
  hired: "https://hired.com/sign_in",
  google: "https://www.google.com",
};

/**
 * Open a headed browser window with the persistent auto-apply profile so the
 * user can sign in to a platform once. The window auto-closes as soon as the
 * login form is gone (i.e. the session is saved), and the session is reused by
 * the bot later for discovery AND submission — no re-auth on every apply.
 */
export async function POST(request: NextRequest) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await request.json().catch(() => ({}))) as { platform?: string };
  const platform = body.platform ?? "google";
  const url = LOGIN_URLS[platform] ?? LOGIN_URLS.google;

  void (async () => {
    try {
      const context = await launchProfile({ headless: false, viewport: { width: 1280, height: 860 } });
      try {
        const page = context.pages()[0] ?? (await context.newPage());
        await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
        // Poll until the login form disappears (session saved), then close so
        // cookies are flushed to disk. Give up after 5 minutes.
        for (let i = 0; i < 150; i++) {
          await new Promise((resolve) => setTimeout(resolve, 2000));
          const hasLogin = await page.locator('input[type="password"]').count().catch(() => 0);
          const current = page.url();
          if (hasLogin === 0 && !/login|signin|auth/i.test(current)) break;
        }
      } finally {
        await context.close().catch(() => {});
      }
    } catch {
      /* headed mode unavailable (e.g. headless server) — nothing to do */
    }
  })();

  return NextResponse.json({ ok: true, platform, url });
}
