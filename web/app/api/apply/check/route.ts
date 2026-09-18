import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { launchProfile } from "@/lib/apply/launch";

export const dynamic = "force-dynamic";

const HOME_URLS: Record<string, string> = {
  linkedin: "https://www.linkedin.com/feed/",
  naukri: "https://www.naukri.com/",
  indeed: "https://in.indeed.com/",
  cutshort: "https://cutshort.io/",
  wellfound: "https://wellfound.com/",
  instahyre: "https://www.instahyre.com/",
  ycombinator: "https://www.workatastartup.com/",
  remoteok: "https://remoteok.com/",
  flexjobs: "https://www.flexjobs.com/",
  hired: "https://hired.com/",
  google: "https://www.google.com/",
};

/**
 * Verify that the persistent profile is actually signed in to a platform.
 * Used after the one-time Connect sign-in so the user can confirm the session
 * was saved (and will be reused without re-asking on every apply).
 */
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const platform = request.nextUrl.searchParams.get("platform") ?? "linkedin";
  const url = HOME_URLS[platform];
  if (!url) return NextResponse.json({ error: "Unknown platform" }, { status: 400 });

  try {
    const context = await launchProfile({ headless: true });
    try {
      const page = context.pages()[0] ?? (await context.newPage());
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
      await page.waitForTimeout(3500);
      const hasLogin = await page.locator('input[type="password"]').count().catch(() => 0);
      const current = page.url();
      const signedIn = hasLogin === 0 && !/login|signin/i.test(current);
      return NextResponse.json({ platform, signedIn });
    } finally {
      await context.close().catch(() => {});
    }
  } catch (err) {
    return NextResponse.json({
      platform,
      signedIn: false,
      error: err instanceof Error ? err.message : "Could not check session.",
    });
  }
}
