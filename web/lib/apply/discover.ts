import type { JobPosting } from "@core/jobs/fit";
import { launchProfile } from "./launch";

export interface DiscoveredJob extends JobPosting {
  source: string;
}

const SEARCH_URLS: Record<string, (q: string) => string> = {
  google: (q) =>
    `https://www.google.com/search?q=${encodeURIComponent(q)}+job+site:linkedin.com+OR+site:naukri.com+OR+site:indeed.com+OR+site:cutshort.io+OR+site:wellfound.com+OR+site:instahyre.com+OR+site:workatastartup.com+OR+site:remoteok.com+OR+site:flexjobs.com+OR+site:hired.com`,
  linkedin: (q) => `https://www.linkedin.com/jobs/search?keywords=${encodeURIComponent(q)}`,
  naukri: (q) => `https://www.naukri.com/${encodeURIComponent(q.replace(/\s+/g, "-"))}-jobs`,
  indeed: (q) => `https://in.indeed.com/jobs?q=${encodeURIComponent(q)}`,
  cutshort: (q) => `https://cutshort.io/jobs?q=${encodeURIComponent(q)}`,
  wellfound: (q) => `https://wellfound.com/role/jobs?q=${encodeURIComponent(q)}`,
  instahyre: (q) => `https://www.instahyre.com/search-jobs/?keywords=${encodeURIComponent(q)}`,
  ycombinator: (q) => `https://www.workatastartup.com/jobs?query=${encodeURIComponent(q)}`,
  remoteok: (q) => `https://remoteok.com/?search=${encodeURIComponent(q)}`,
  flexjobs: (q) => `https://www.flexjobs.com/search?search=${encodeURIComponent(q)}`,
  hired: (q) => `https://hired.com/search?q=${encodeURIComponent(q)}`,
};

type Page = import("playwright").Page;

async function extractSearchLinks(page: Page): Promise<Array<{ title: string; link: string }>> {
  return page.evaluate(() => {
    const out: Array<{ title: string; link: string }> = [];
    const seen = new Set<string>();
    for (const a of Array.from(document.querySelectorAll("a"))) {
      const title = (a.innerText || "").replace(/\s+/g, " ").trim();
      const href = (a.getAttribute("href") || "").trim();
      if (!title || title.length < 14) continue;
      if (!/^https?:\/\//.test(href)) continue;
      if (seen.has(title)) continue;
      seen.add(title);
      out.push({ title, link: href });
    }
    return out.slice(0, 18);
  });
}

/** Pull the job-description text out of an individual posting page. */
async function fetchJobDescription(page: Page, url: string): Promise<string> {
  try {
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
    await page.waitForTimeout(2500);
    const text = await page.evaluate(() => {
      const pick =
        document.querySelector("article") ||
        document.querySelector('[role="main"]') ||
        document.querySelector("main") ||
        document.body;
      return (pick ? pick.innerText : "") || "";
    });
    return text.replace(/\s+/g, " ").trim().slice(0, 8000);
  } catch {
    return "";
  }
}

/**
 * Search the given platforms and return job postings with full descriptions.
 * Uses the persistent logged-in profile (same one used for submission) so
 * sessions help on gated platforms; results are best-effort (platforms change
 * their markup and may block bots).
 */
export async function discoverJobs(
  query: string,
  platforms: string[],
  cap: number,
): Promise<DiscoveredJob[]> {
  const jobs: DiscoveredJob[] = [];
  const seen = new Set<string>();
  const browser = await launchProfile({ headless: true });
  const maxPerPlatform = Math.max(3, Math.ceil(cap / platforms.length));
  try {
    for (const platform of platforms) {
      if (jobs.length >= cap) break;
      let links: Array<{ title: string; link: string }> = [];
      const searchPage = await browser.newPage();
      try {
        const url = SEARCH_URLS[platform]?.(query) ?? SEARCH_URLS.google(query);
        await searchPage.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
        await searchPage.waitForTimeout(4000);
        links = await extractSearchLinks(searchPage);
      } catch {
        /* platform search failed; continue to next platform */
      } finally {
        await searchPage.close().catch(() => {});
      }

      for (const link of links.slice(0, maxPerPlatform)) {
        if (jobs.length >= cap) break;
        if (seen.has(link.link)) continue;
        seen.add(link.link);
        const descPage = await browser.newPage();
        const description = await fetchJobDescription(descPage, link.link);
        await descPage.close().catch(() => {});
        if (description.length < 200) continue;
        jobs.push({
          title: link.title,
          url: link.link,
          description,
          source: platform,
        });
      }
    }
  } finally {
    await browser.close().catch(() => {});
  }
  return jobs;
}
