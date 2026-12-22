/**
 * Jobs straight from company career pages hosted on Greenhouse, Lever and
 * Ashby. These boards expose public JSON, and their application forms need
 * no job-board account: candidates apply directly to the employer.
 */

export interface CompanyBoard {
  ats: "greenhouse" | "lever" | "ashby";
  token: string;
  company: string;
}

export const COMPANY_BOARDS: CompanyBoard[] = [
  // India-headquartered / large India hiring
  { ats: "lever", token: "paytm", company: "Paytm" },
  { ats: "lever", token: "meesho", company: "Meesho" },
  { ats: "lever", token: "cred", company: "CRED" },
  { ats: "lever", token: "zeta", company: "Zeta" },
  { ats: "greenhouse", token: "groww", company: "Groww" },
  // Global, many remote / India roles
  { ats: "greenhouse", token: "stripe", company: "Stripe" },
  { ats: "greenhouse", token: "cloudflare", company: "Cloudflare" },
  { ats: "greenhouse", token: "gitlab", company: "GitLab" },
  { ats: "greenhouse", token: "databricks", company: "Databricks" },
  { ats: "greenhouse", token: "mongodb", company: "MongoDB" },
  { ats: "greenhouse", token: "elastic", company: "Elastic" },
  { ats: "greenhouse", token: "okta", company: "Okta" },
  { ats: "greenhouse", token: "coinbase", company: "Coinbase" },
  { ats: "greenhouse", token: "airbnb", company: "Airbnb" },
  { ats: "greenhouse", token: "figma", company: "Figma" },
  { ats: "greenhouse", token: "reddit", company: "Reddit" },
  { ats: "greenhouse", token: "robinhood", company: "Robinhood" },
  { ats: "greenhouse", token: "grafanalabs", company: "Grafana Labs" },
  { ats: "greenhouse", token: "twilio", company: "Twilio" },
  { ats: "greenhouse", token: "instacart", company: "Instacart" },
  { ats: "greenhouse", token: "gusto", company: "Gusto" },
  { ats: "greenhouse", token: "dropbox", company: "Dropbox" },
  { ats: "greenhouse", token: "vercel", company: "Vercel" },
  { ats: "greenhouse", token: "duolingo", company: "Duolingo" },
  { ats: "greenhouse", token: "discord", company: "Discord" },
  { ats: "lever", token: "spotify", company: "Spotify" },
  { ats: "ashby", token: "openai", company: "OpenAI" },
  { ats: "ashby", token: "notion", company: "Notion" },
  { ats: "ashby", token: "ramp", company: "Ramp" },
  { ats: "ashby", token: "supabase", company: "Supabase" },
  { ats: "ashby", token: "vanta", company: "Vanta" },
  { ats: "ashby", token: "replit", company: "Replit" },
  { ats: "ashby", token: "linear", company: "Linear" },
  { ats: "ashby", token: "posthog", company: "PostHog" },
];

/** A posting from a board listing, before its full description is loaded. */
export interface BoardPosting {
  id: string;
  title: string;
  company: string;
  location?: string;
  url: string;
  applyUrl?: string;
  postedAt?: string;
  remote?: boolean;
  /** Present when the listing already includes it (Lever, Ashby). */
  description?: string;
  /** Greenhouse: fetch the description lazily. */
  detailUrl?: string;
}

type Json = Record<string, unknown>;

export async function listBoard(
  board: CompanyBoard,
  getJson: <T>(url: string) => Promise<T>,
  htmlToText: (html: string) => string,
): Promise<BoardPosting[]> {
  if (board.ats === "greenhouse") {
    const data = await getJson<{ jobs: Json[] }>(`https://boards-api.greenhouse.io/v1/boards/${board.token}/jobs`);
    return data.jobs.map((j) => {
      const loc = (j.location as { name?: string } | undefined)?.name;
      return {
        id: `gh-${board.token}-${j.id}`,
        title: String(j.title ?? "").trim(),
        company: board.company,
        location: loc,
        url: String(j.absolute_url),
        applyUrl: `${String(j.absolute_url)}#app`,
        postedAt: String(j.first_published ?? j.updated_at ?? ""),
        remote: /remote/i.test(loc ?? ""),
        detailUrl: `https://boards-api.greenhouse.io/v1/boards/${board.token}/jobs/${j.id}`,
      };
    });
  }

  if (board.ats === "lever") {
    const data = await getJson<Json[]>(`https://api.lever.co/v0/postings/${board.token}?mode=json`);
    return data.map((j) => {
      const cat = (j.categories ?? {}) as { location?: string; allLocations?: string[] };
      const lists = (j.lists as Array<{ text: string; content: string }> | undefined) ?? [];
      const description = [
        String(j.descriptionPlain ?? ""),
        ...lists.map((l) => `${l.text}\n${htmlToText(l.content)}`),
        String(j.additionalPlain ?? ""),
      ]
        .filter((x) => x.trim())
        .join("\n\n");
      return {
        id: `lever-${board.token}-${j.id}`,
        title: titleCase(String(j.text ?? "")),
        company: board.company,
        location: cat.location ? titleCase(cat.location) : undefined,
        url: String(j.hostedUrl),
        applyUrl: String(j.applyUrl ?? j.hostedUrl),
        postedAt: j.createdAt ? new Date(Number(j.createdAt)).toISOString() : undefined,
        remote: String(j.workplaceType ?? "") === "remote",
        description,
      };
    });
  }

  const data = await getJson<{ jobs: Json[] }>(
    `https://api.ashbyhq.com/posting-api/job-board/${board.token}?includeCompensation=true`,
  );
  return data.jobs
    .filter((j) => j.isListed !== false)
    .map((j) => {
      const comp = j.compensation as { scrapeableCompensationSalarySummary?: string | null } | undefined;
      const description = String(j.descriptionPlain ?? "") || htmlToText(String(j.descriptionHtml ?? ""));
      return {
        id: `ashby-${board.token}-${j.id}`,
        title: String(j.title ?? "").trim(),
        company: board.company,
        location: [j.location, j.isRemote ? "Remote" : null].filter(Boolean).join(" · ") || undefined,
        url: String(j.jobUrl),
        applyUrl: String(j.applyUrl ?? j.jobUrl),
        postedAt: j.publishedAt ? String(j.publishedAt) : undefined,
        remote: Boolean(j.isRemote),
        description: comp?.scrapeableCompensationSalarySummary
          ? `${description}\n\nCompensation: ${comp.scrapeableCompensationSalarySummary}`
          : description,
      };
    });
}

/** Greenhouse returns the description HTML-escaped inside JSON. */
export async function greenhouseDescription(
  detailUrl: string,
  getJson: <T>(url: string) => Promise<T>,
  htmlToText: (html: string) => string,
  decodeEntities: (s: string) => string,
): Promise<string> {
  const d = await getJson<{ content?: string }>(detailUrl);
  return htmlToText(decodeEntities(d.content ?? ""));
}

function titleCase(s: string): string {
  // Lever titles are often all-lowercase ("area collections manager chennai").
  if (s !== s.toLowerCase()) return s.trim();
  return s.trim().replace(/\b([a-z])/g, (m) => m.toUpperCase());
}
