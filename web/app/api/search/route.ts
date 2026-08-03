import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const PLATFORMS: Record<string, (q: string) => string> = {
  google: (q) =>
    `https://www.google.com/search?q=${encodeURIComponent(q)}+job+site:linkedin.com+OR+site:naukri.com+OR+site:indeed.com+OR+site:glassdoor.com+OR+site:cutshort.io+OR+site:wellfound.com+OR+site:instahyre.com+OR+site:workatastartup.com+OR+site:remoteok.com+OR+site:flexjobs.com+OR+site:hired.com`,
  linkedin: (q) => `https://www.linkedin.com/jobs/search?keywords=${encodeURIComponent(q)}`,
  naukri: (q) => `https://www.naukri.com/${encodeURIComponent(q.replace(/\s+/g, "-"))}-jobs`,
  indeed: (q) => `https://in.indeed.com/jobs?q=${encodeURIComponent(q)}`,
  glassdoor: (q) => `https://www.glassdoor.com/Job/jobs.htm?sc.keyword=${encodeURIComponent(q)}`,
  cutshort: (q) => `https://cutshort.io/jobs?q=${encodeURIComponent(q)}`,
  wellfound: (q) => `https://wellfound.com/role/jobs?q=${encodeURIComponent(q)}`,
  instahyre: (q) => `https://www.instahyre.com/search-jobs/?keywords=${encodeURIComponent(q)}`,
  ycombinator: (q) => `https://www.workatastartup.com/jobs?query=${encodeURIComponent(q)}`,
  remoteok: (q) => `https://remoteok.com/?search=${encodeURIComponent(q)}`,
  flexjobs: (q) => `https://www.flexjobs.com/search?search=${encodeURIComponent(q)}`,
  hired: (q) => `https://hired.com/search?q=${encodeURIComponent(q)}`,
};

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";
  const platform = request.nextUrl.searchParams.get("platform") ?? "google";

  if (!q) {
    return NextResponse.json({ jobs: [], error: "Missing query." }, { status: 400 });
  }

  const url = PLATFORMS[platform]?.(q) ?? PLATFORMS.google(q);

  try {
    const { chromium } = await import("playwright");
    const browser = await chromium.launch({ headless: true });
    try {
      const page = await browser.newPage({ userAgent: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36" });
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
      await page.waitForTimeout(4500);

      const raw = await page.evaluate(() => {
        const out: Array<{ title: string; link: string; snippet: string }> = [];
        const seen = new Set<string>();
        for (const a of Array.from(document.querySelectorAll("a"))) {
          const title = (a.innerText || "").replace(/\s+/g, " ").trim();
          const href = a.getAttribute("href") || "";
          if (!title || title.length < 14) continue;
          if (!/^https?:\/\//.test(href)) continue;
          if (seen.has(title)) continue;
          seen.add(title);
          const snippet = (a.parentElement?.parentElement?.parentElement?.innerText || "")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 400);
          out.push({ title, link: href, snippet });
        }
        return out.slice(0, 12);
      });

      const jobs = raw
        .filter((r) => r.snippet && r.snippet.length > 60)
        .map((r) => ({
          title: r.title,
          url: r.link,
          description: `${r.snippet}\n\nSource: ${new URL(r.link).hostname} — ${r.title}`,
        }));

      return NextResponse.json({ jobs, platform, query: q });
    } finally {
      await browser.close().catch(() => {});
    }
  } catch (err) {
    return NextResponse.json(
      {
        jobs: [],
        error:
          err instanceof Error && /executable doesn't exist|browserType\.launch/.test(err.message)
            ? "Playwright chromium is not installed. Run: npx playwright install chromium"
            : "Search failed. Try pasting a job description instead.",
      },
      { status: 500 },
    );
  }
}
