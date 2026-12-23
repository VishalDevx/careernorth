/**
 * Job search across public job-board APIs. Every source returns full job
 * descriptions, so fit scoring works on real requirements rather than a
 * snippet scraped from a search page. Sources fail independently: one board
 * being down or rate-limited never breaks the search.
 */

export interface SearchJob {
  id: string;
  title: string;
  company?: string;
  location?: string;
  url: string;
  description: string;
  source: string;
  postedAt?: string;
  salary?: string;
  remote?: boolean;
  /** Direct link to the application form, when the board exposes one. */
  applyUrl?: string;
  /** "direct": the employer's own form (no job-board account needed). */
  applyType?: "direct" | "board";
}

export interface SourceResult {
  source: string;
  ok: boolean;
  count: number;
  error?: string;
}

export const API_SOURCES = ["companies", "remotive", "remoteok", "arbeitnow", "himalayas", "jobicy", "linkedin"] as const;
export type ApiSource = (typeof API_SOURCES)[number];

/** Boards without a public API: we hand the user a ready-made search link. */
export const LINK_PLATFORMS: Record<string, { label: string; url: (q: string, loc: string) => string }> = {
  naukri: {
    label: "Naukri",
    url: (q, loc) =>
      `https://www.naukri.com/${slugify(q)}-jobs${loc ? `-in-${slugify(loc)}` : ""}`,
  },
  indeed: {
    label: "Indeed",
    url: (q, loc) => `https://www.indeed.com/jobs?q=${enc(q)}${loc ? `&l=${enc(loc)}` : ""}`,
  },
  glassdoor: {
    label: "Glassdoor",
    url: (q) => `https://www.glassdoor.com/Job/jobs.htm?sc.keyword=${enc(q)}`,
  },
  wellfound: { label: "Wellfound", url: (q) => `https://wellfound.com/jobs?q=${enc(q)}` },
  instahyre: {
    label: "Instahyre",
    url: (q) => `https://www.instahyre.com/search-jobs/?keywords=${enc(q)}`,
  },
  cutshort: { label: "Cutshort", url: (q) => `https://cutshort.io/jobs?q=${enc(q)}` },
  ycombinator: {
    label: "Work at a Startup",
    url: (q) => `https://www.workatastartup.com/jobs?query=${enc(q)}`,
  },
  google: {
    label: "Google Jobs",
    url: (q, loc) => `https://www.google.com/search?q=${enc(`${q} jobs${loc ? ` in ${loc}` : ""}`)}&ibp=htl;jobs`,
  },
};

const enc = encodeURIComponent;
function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

import { COMPANY_BOARDS, greenhouseDescription, listBoard, type BoardPosting, type CompanyBoard } from "./company-boards.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";
const TIMEOUT_MS = 9000;

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "application/json" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

async function getText(url: string): Promise<string> {
  const res = await fetch(url, {
    headers: { "User-Agent": UA, Accept: "text/html" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(res.status === 429 ? "rate limited" : `HTTP ${res.status}`);
  return res.text();
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
  hellip: "…",
  bull: "•",
};

export function decodeEntities(s: string): string {
  return s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const code = e[1].toLowerCase() === "x" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

// Windows-1252 characters for bytes 0x80-0x9F (where it differs from Latin-1).
const CP1252: Record<string, number> = {
  "€": 0x80, "‚": 0x82, "ƒ": 0x83, "„": 0x84, "…": 0x85, "†": 0x86, "‡": 0x87, "ˆ": 0x88, "‰": 0x89,
  "Š": 0x8a, "‹": 0x8b, "Œ": 0x8c, "Ž": 0x8e, "‘": 0x91, "’": 0x92, "“": 0x93, "”": 0x94, "•": 0x95,
  "–": 0x96, "—": 0x97, "˜": 0x98, "™": 0x99, "š": 0x9a, "›": 0x9b, "œ": 0x9c, "ž": 0x9e, "Ÿ": 0x9f,
};

/**
 * Repair UTF-8 text that was decoded as Windows-1252 somewhere upstream
 * ("doctorâ€™s" → "doctor’s"). Some feeds (RemoteOK) ship it this way.
 * Returns the input unchanged unless the repair produces valid UTF-8.
 */
export function fixMojibake(s: string): string {
  if (!/[ÂÃâ][\u0080-¿€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/.test(s)) return s;
  const bytes: number[] = [];
  for (const ch of s) {
    const code = ch.codePointAt(0)!;
    if (code < 0x100) bytes.push(code);
    else if (CP1252[ch] !== undefined) bytes.push(CP1252[ch]);
    else return s; // a real non-Latin character: the text isn't double-encoded
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes));
  } catch {
    return s;
  }
}

/** Turn job-board HTML into readable plain text that keeps list structure. */
export function htmlToText(html: string): string {
  return decodeEntities(
    html
      .replace(/<(script|style)[^>]*>[\s\S]*?<\/\1>/gi, "")
      .replace(/<li[^>]*>/gi, "\n- ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|div|h[1-6]|ul|ol|tr)>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/[ \t ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n+(?=- )/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

// ── Sources ────────────────────────────────────────────────────────────────

async function remotive(q: string): Promise<SearchJob[]> {
  const data = await getJson<{
    jobs: Array<{
      id: number;
      url: string;
      title: string;
      company_name: string;
      candidate_required_location?: string;
      publication_date?: string;
      salary?: string;
      description: string;
    }>;
  }>(`https://remotive.com/api/remote-jobs?search=${enc(q)}&limit=40`);
  return data.jobs.map((j) => ({
    id: `remotive-${j.id}`,
    title: j.title,
    company: j.company_name?.trim(),
    location: j.candidate_required_location || "Remote",
    url: j.url,
    description: htmlToText(j.description),
    source: "remotive",
    postedAt: j.publication_date,
    salary: j.salary || undefined,
    remote: true,
  }));
}

async function remoteok(q: string): Promise<SearchJob[]> {
  // RemoteOK filters by tag; use the most specific word of the query.
  const tag = q
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => !STOPWORDS.has(w))
    .sort((a, b) => b.length - a.length)[0];
  const data = await getJson<Array<Record<string, unknown>>>(
    `https://remoteok.com/api${tag ? `?tag=${enc(tag)}` : ""}`,
  );
  return data
    .filter((j) => typeof j.position === "string")
    .map((j) => {
      const min = Number(j.salary_min) || 0;
      const max = Number(j.salary_max) || 0;
      return {
        id: `remoteok-${j.id}`,
        title: fixMojibake(String(j.position)),
        company: j.company ? fixMojibake(String(j.company)) : undefined,
        location: j.location ? fixMojibake(String(j.location)) : "Remote",
        url: String(j.url ?? j.apply_url ?? "https://remoteok.com"),
        description:
          fixMojibake(htmlToText(String(j.description ?? ""))) || `Tags: ${(j.tags as string[] | undefined)?.join(", ") ?? ""}`,
        source: "remoteok",
        postedAt: j.date ? String(j.date) : undefined,
        salary: min && max ? `$${Math.round(min / 1000)}k – $${Math.round(max / 1000)}k` : undefined,
        remote: true,
      };
    });
}

async function arbeitnow(q: string): Promise<SearchJob[]> {
  const data = await getJson<{
    data: Array<{
      slug: string;
      company_name: string;
      title: string;
      description: string;
      remote: boolean;
      url: string;
      location: string;
      created_at: number;
    }>;
  }>(`https://www.arbeitnow.com/api/job-board-api?search=${enc(q)}`);
  return data.data.map((j) => ({
    id: `arbeitnow-${j.slug}`,
    title: j.title,
    company: j.company_name,
    location: j.remote ? `${j.location} · Remote` : j.location,
    url: j.url,
    description: htmlToText(j.description),
    source: "arbeitnow",
    postedAt: j.created_at ? new Date(j.created_at * 1000).toISOString() : undefined,
    remote: j.remote,
  }));
}

async function himalayas(q: string): Promise<SearchJob[]> {
  const data = await getJson<{
    jobs: Array<{
      guid: string;
      title: string;
      companyName: string;
      description: string;
      applicationLink: string;
      locationRestrictions?: string[];
      pubDate?: number;
      minSalary?: number | null;
      maxSalary?: number | null;
      currency?: string;
    }>;
  }>(`https://himalayas.app/jobs/api/search?q=${enc(q)}`);
  return data.jobs.map((j) => ({
    id: `himalayas-${j.guid}`,
    title: j.title,
    company: j.companyName,
    location: j.locationRestrictions?.length
      ? `Remote · ${j.locationRestrictions.slice(0, 3).join(", ")}${j.locationRestrictions.length > 3 ? "…" : ""}`
      : "Remote · Worldwide",
    url: j.applicationLink || j.guid,
    description: htmlToText(j.description),
    source: "himalayas",
    postedAt: j.pubDate ? new Date(j.pubDate * 1000).toISOString() : undefined,
    salary:
      j.minSalary && j.maxSalary
        ? `${j.currency ?? "USD"} ${Math.round(j.minSalary / 1000)}k – ${Math.round(j.maxSalary / 1000)}k`
        : undefined,
    remote: true,
  }));
}

async function jobicy(q: string): Promise<SearchJob[]> {
  const tag = q
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => !STOPWORDS.has(w))
    .join(" ");
  const data = await getJson<{
    jobs?: Array<{
      id: number;
      url: string;
      jobTitle: string;
      companyName: string;
      jobGeo?: string;
      jobDescription: string;
      pubDate?: string;
      annualSalaryMin?: number;
      annualSalaryMax?: number;
      salaryCurrency?: string;
    }>;
  }>(`https://jobicy.com/api/v2/remote-jobs?count=50${tag ? `&tag=${enc(tag)}` : ""}`);
  return (data.jobs ?? []).map((j) => ({
    id: `jobicy-${j.id}`,
    title: decodeEntities(j.jobTitle),
    company: j.companyName,
    location: j.jobGeo ? `Remote · ${j.jobGeo}` : "Remote",
    url: j.url,
    description: htmlToText(j.jobDescription),
    source: "jobicy",
    postedAt: j.pubDate,
    salary:
      j.annualSalaryMin && j.annualSalaryMax
        ? `${j.salaryCurrency ?? "USD"} ${Math.round(j.annualSalaryMin / 1000)}k – ${Math.round(j.annualSalaryMax / 1000)}k`
        : undefined,
    remote: true,
  }));
}

/**
 * LinkedIn's public (logged-out) jobs pages. Best effort: LinkedIn rate-limits
 * aggressively, so this can return nothing — the other sources still work.
 */
async function linkedin(q: string, location: string): Promise<SearchJob[]> {
  const html = await getText(
    `https://www.linkedin.com/jobs-guest/jobs/api/seeMoreJobPostings/search?keywords=${enc(q)}&location=${enc(
      location || "Worldwide",
    )}&start=0`,
  );
  const cards = html.split(/<li[\s>]/).slice(1);
  const jobs: SearchJob[] = [];
  for (const card of cards) {
    const id = card.match(/urn:li:jobPosting:(\d+)/)?.[1];
    const title = card.match(/base-search-card__title[^>]*>([\s\S]*?)</)?.[1];
    const company = card.match(/base-search-card__subtitle[^>]*>[\s\S]*?>([\s\S]*?)<\/a>/)?.[1]
      ?? card.match(/base-search-card__subtitle[^>]*>([\s\S]*?)</)?.[1];
    const loc = card.match(/job-search-card__location[^>]*>([\s\S]*?)</)?.[1];
    const href = card.match(/base-card__full-link[^>]*href="([^"]+)"/)?.[1];
    const posted = card.match(/<time[^>]*datetime="([^"]+)"/)?.[1];
    if (!id || !title) continue;
    jobs.push({
      id: `linkedin-${id}`,
      title: decodeEntities(title.trim()),
      company: company ? decodeEntities(company.trim()) : undefined,
      location: loc ? decodeEntities(loc.trim()) : undefined,
      url: href ? decodeEntities(href).split("?")[0] : `https://www.linkedin.com/jobs/view/${id}`,
      description: "",
      source: "linkedin",
      postedAt: posted,
    });
  }

  // Fetch full descriptions for the first few; stop at the first rate-limit.
  for (const job of jobs.slice(0, 8)) {
    try {
      const page = await getText(
        `https://www.linkedin.com/jobs-guest/jobs/api/jobPosting/${job.id.replace("linkedin-", "")}`,
      );
      const body = page.match(/show-more-less-html__markup[^>]*>([\s\S]*?)<\/div>/)?.[1];
      if (body) job.description = htmlToText(body);
    } catch {
      break;
    }
  }
  for (const job of jobs) {
    if (!job.description) {
      job.description = `${job.title}${job.company ? ` at ${job.company}` : ""}${
        job.location ? ` — ${job.location}` : ""
      }.\n(Full description unavailable from LinkedIn right now — open the posting and paste it for an accurate score.)`;
    }
  }
  return jobs;
}

// Board listings change slowly; cache each one for 30 minutes across queries.
const boardCache = new Map<string, { at: number; postings: BoardPosting[] }>();
const BOARD_CACHE_MS = 30 * 60 * 1000;

async function cachedBoard(board: CompanyBoard): Promise<BoardPosting[]> {
  const key = `${board.ats}:${board.token}`;
  const hit = boardCache.get(key);
  if (hit && Date.now() - hit.at < BOARD_CACHE_MS) return hit.postings;
  const postings = await listBoard(board, getJson, htmlToText);
  boardCache.set(key, { at: Date.now(), postings });
  return postings;
}

/** Search company career pages (Greenhouse / Lever / Ashby). */
async function companyBoards(q: string, location: string): Promise<SearchJob[]> {
  const settled = await Promise.allSettled(COMPANY_BOARDS.map(cachedBoard));
  const matches: Array<{ p: BoardPosting; rel: number }> = [];
  for (const r of settled) {
    if (r.status !== "fulfilled") continue;
    for (const p of r.value) {
      const rel = relevance({ title: p.title, description: p.description ?? "" }, q);
      if (rel > 0 && matchesLocation(p, location)) matches.push({ p, rel });
    }
  }
  if (matches.length === 0 && settled.every((r) => r.status === "rejected")) {
    throw new Error("company boards unreachable");
  }
  matches.sort((a, b) => b.rel - a.rel);
  const top = matches.slice(0, 40).map((m) => m.p);

  // Greenhouse listings have no description: load the best matches' details.
  const needDetail = top.filter((p) => !p.description && p.detailUrl).slice(0, 20);
  await Promise.allSettled(
    needDetail.map(async (p) => {
      p.description = await greenhouseDescription(p.detailUrl!, getJson, htmlToText, decodeEntities);
    }),
  );

  return top
    .filter((p) => p.description)
    .map((p) => ({
      id: p.id,
      title: p.title,
      company: p.company,
      location: p.location,
      url: p.url,
      applyUrl: p.applyUrl,
      applyType: "direct" as const,
      description: p.description!,
      source: "company",
      postedAt: p.postedAt,
      remote: p.remote,
    }));
}

const FETCHERS: Record<ApiSource, (q: string, location: string) => Promise<SearchJob[]>> = {
  companies: companyBoards,
  remotive,
  remoteok,
  arbeitnow,
  himalayas,
  jobicy,
  linkedin,
};

// ── Relevance ──────────────────────────────────────────────────────────────

const STOPWORDS = new Set([
  "a", "an", "and", "or", "the", "in", "at", "for", "of", "to", "with", "job", "jobs", "role", "roles",
  "remote", "hybrid", "onsite", "position", "opening", "openings", "hiring", "work", "from", "home",
]);

function tokens(q: string): string[] {
  return q
    .toLowerCase()
    .split(/[^a-z0-9+#.]+/)
    .map((t) => t.replace(/^\.+|\.+$/g, ""))
    .filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

/** Score a job against the query; 0 means irrelevant. */
export function relevance(job: Pick<SearchJob, "title" | "description">, q: string): number {
  const terms = tokens(q);
  if (terms.length === 0) return 1;
  const title = job.title.toLowerCase();
  const body = job.description.toLowerCase().slice(0, 6000);
  let score = 0;
  let inTitle = 0;
  for (const t of terms) {
    const re = new RegExp(`(?<![a-z0-9])${t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "i");
    if (re.test(title)) {
      score += 3;
      inTitle += 1;
    } else if (re.test(body)) score += 1;
    else score -= 1;
  }
  // Require the title to mention at least one query term, so a search for
  // "react developer" doesn't return copywriters whose ads mention React once.
  if (inTitle === 0) return 0;
  return Math.max(0, score);
}

// ── Aggregation ────────────────────────────────────────────────────────────

const cache = new Map<string, { at: number; jobs: SearchJob[] }>();
const CACHE_MS = 10 * 60 * 1000;

async function fromSource(source: ApiSource, q: string, location: string): Promise<SearchJob[]> {
  const key = `${source}|${q.toLowerCase()}|${location.toLowerCase()}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.jobs;
  const jobs = await FETCHERS[source](q, location);
  cache.set(key, { at: Date.now(), jobs });
  if (cache.size > 200) cache.delete(cache.keys().next().value as string);
  return jobs;
}

export async function searchJobs(
  q: string,
  opts: { sources?: ApiSource[]; location?: string; limit?: number } = {},
): Promise<{ jobs: SearchJob[]; sources: SourceResult[] }> {
  const sources = opts.sources?.length ? opts.sources : API_SOURCES.filter((s) => s !== "linkedin");
  const location = opts.location?.trim() ?? "";
  const limit = opts.limit ?? 40;

  const settled = await Promise.allSettled(sources.map((s) => fromSource(s, q, location)));
  const results: SourceResult[] = [];
  const all: Array<SearchJob & { _rel: number }> = [];
  const seen = new Set<string>();

  settled.forEach((r, i) => {
    const source = sources[i];
    if (r.status === "rejected") {
      results.push({ source, ok: false, count: 0, error: errMessage(r.reason) });
      return;
    }
    let count = 0;
    for (const job of r.value) {
      const rel = source === "linkedin" ? Math.max(1, relevance(job, q)) : relevance(job, q);
      if (rel <= 0) continue;
      if (location && source !== "linkedin" && !matchesLocation(job, location)) continue;
      // The same posting is often syndicated to several boards.
      const dedupe = `${job.title.toLowerCase().replace(/\W+/g, "")}|${(job.company ?? "").toLowerCase().replace(/\W+/g, "")}`;
      if (seen.has(dedupe)) continue;
      seen.add(dedupe);
      all.push({ ...job, _rel: rel });
      count += 1;
    }
    results.push({ source, ok: true, count });
  });

  all.sort((a, b) => b._rel - a._rel || (Date.parse(b.postedAt ?? "") || 0) - (Date.parse(a.postedAt ?? "") || 0));
  return {
    jobs: all.slice(0, limit).map(({ _rel, ...j }) => ({ ...j, description: j.description.slice(0, 12000) })),
    sources: results,
  };
}

/** Country names also match their major cities/states as written on job boards. */
const PLACE_ALIASES: Record<string, string[]> = {
  india: [
    "india", "bengaluru", "bangalore", "mumbai", "pune", "hyderabad", "chennai", "delhi", "new delhi", "gurgaon",
    "gurugram", "noida", "kolkata", "ahmedabad", "karnataka", "maharashtra", "telangana", "tamil nadu", "kochi", "jaipur", "apac",
  ],
  usa: ["usa", "united states", "us-", "u.s.", "new york", "nyc", "san francisco", "sf", "seattle", "austin", "boston", "chicago", "remote - us", "north america"],
  uk: ["uk", "united kingdom", "london", "manchester", "edinburgh", "emea", "europe"],
  germany: ["germany", "berlin", "munich", "hamburg", "frankfurt", "emea", "europe"],
  canada: ["canada", "toronto", "vancouver", "montreal", "north america"],
};
PLACE_ALIASES["us"] = PLACE_ALIASES.usa;
PLACE_ALIASES["united states"] = PLACE_ALIASES.usa;
PLACE_ALIASES["bangalore"] = ["bengaluru", "bangalore"];
PLACE_ALIASES["bengaluru"] = PLACE_ALIASES.bangalore;
PLACE_ALIASES["gurgaon"] = ["gurgaon", "gurugram"];

export function matchesLocation(job: { location?: string; remote?: boolean }, location: string): boolean {
  const loc = location.toLowerCase().trim();
  if (!loc) return true;
  if (/^(remote|anywhere|worldwide)$/.test(loc)) return Boolean(job.remote) || /remote/i.test(job.location ?? "");
  const hay = `${job.location ?? ""}`.toLowerCase();
  if (/worldwide|anywhere/.test(hay) || hay === "remote") return true;
  const names = PLACE_ALIASES[loc] ?? [loc];
  return names.some((n) => hay.includes(n));
}

function errMessage(e: unknown): string {
  if (e instanceof Error) {
    if (e.name === "TimeoutError" || e.name === "AbortError") return "timed out";
    return e.message.slice(0, 120);
  }
  return "failed";
}
