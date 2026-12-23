/**
 * Reads a public GitHub profile so the resume builder can turn real repos
 * into a PROJECTS section. Server-only. Works without a token (60 requests/hour
 * per server IP); set GITHUB_TOKEN in web/.env for 5,000/hour.
 */

export interface GithubRepoSummary {
  name: string;
  url: string;
  description: string;
  language: string | null;
  languages: string[];
  topics: string[];
  stars: number;
  forks: number;
  homepage: string | null;
  pushedAt: string;
  /** First part of the README, markdown stripped. */
  readme: string;
}

export interface GithubProfile {
  login: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  blog: string | null;
  company: string | null;
  url: string;
  followers: number;
  publicRepos: number;
  createdAt: string;
  topLanguages: string[];
  repos: GithubRepoSummary[];
}

const API = "https://api.github.com";

function headers(accept = "application/vnd.github+json"): HeadersInit {
  const h: Record<string, string> = {
    accept,
    "user-agent": "careernorth-resume-builder",
    "x-github-api-version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) h.authorization = `Bearer ${token}`;
  return h;
}

async function gh<T>(path: string): Promise<T> {
  const res = await fetch(`${API}${path}`, { headers: headers(), signal: AbortSignal.timeout(15_000), cache: "no-store" });
  if (res.status === 404) throw new Error("GitHub user not found.");
  if (res.status === 403 || res.status === 429) {
    throw new Error("GitHub rate limit reached. Try again in an hour, or add GITHUB_TOKEN to web/.env.");
  }
  if (!res.ok) throw new Error(`GitHub API ${res.status}`);
  return (await res.json()) as T;
}

/** Accepts "octocat", "@octocat" or "https://github.com/octocat". */
export function normalizeGithubUsername(input: string): string | null {
  const s = input.trim().replace(/^@/, "");
  const fromUrl = s.match(/github\.com\/([A-Za-z0-9-]{1,39})/i)?.[1];
  const login = fromUrl ?? s;
  return /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(login) ? login : null;
}

function stripMarkdown(md: string): string {
  return md
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^#+\s*/gm, "")
    .replace(/[*_`>|]/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function readme(login: string, repo: string): Promise<string> {
  try {
    const res = await fetch(`${API}/repos/${login}/${repo}/readme`, {
      headers: headers("application/vnd.github.raw"),
      signal: AbortSignal.timeout(10_000),
      cache: "no-store",
    });
    if (!res.ok) return "";
    return stripMarkdown(await res.text()).slice(0, 1200);
  } catch {
    return "";
  }
}

interface RawRepo {
  name: string;
  html_url: string;
  description: string | null;
  language: string | null;
  topics?: string[];
  stargazers_count: number;
  forks_count: number;
  homepage: string | null;
  pushed_at: string;
  fork: boolean;
  archived: boolean;
  size: number;
}

/** Score a repo by how much it says about the person: stars, recency, substance. */
function repoWeight(r: RawRepo): number {
  const ageDays = (Date.now() - Date.parse(r.pushed_at)) / 86_400_000;
  const recency = Math.max(0, 1 - ageDays / 730);
  return r.stargazers_count * 3 + r.forks_count * 2 + recency * 10 + (r.description ? 3 : 0) + Math.min(r.size / 500, 5);
}

export async function fetchGithubProfile(username: string, maxRepos = 8): Promise<GithubProfile> {
  const login = normalizeGithubUsername(username);
  if (!login) throw new Error("That doesn't look like a GitHub username.");

  const user = await gh<{
    login: string;
    name: string | null;
    bio: string | null;
    location: string | null;
    blog: string | null;
    company: string | null;
    html_url: string;
    followers: number;
    public_repos: number;
    created_at: string;
  }>(`/users/${login}`);

  const all = await gh<RawRepo[]>(`/users/${login}/repos?per_page=100&sort=pushed&type=owner`);
  const own = all.filter((r) => !r.fork && !r.archived && r.name.toLowerCase() !== login.toLowerCase());
  const picked = [...own].sort((a, b) => repoWeight(b) - repoWeight(a)).slice(0, maxRepos);

  const langCount = new Map<string, number>();
  for (const r of own) if (r.language) langCount.set(r.language, (langCount.get(r.language) ?? 0) + 1);

  const repos = await Promise.all(
    picked.map(async (r): Promise<GithubRepoSummary> => {
      const [langs, text] = await Promise.all([
        gh<Record<string, number>>(`/repos/${login}/${r.name}/languages`).catch(() => ({}) as Record<string, number>),
        readme(login, r.name),
      ]);
      return {
        name: r.name,
        url: r.html_url,
        description: r.description ?? "",
        language: r.language,
        languages: Object.entries(langs)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([l]) => l),
        topics: r.topics ?? [],
        stars: r.stargazers_count,
        forks: r.forks_count,
        homepage: r.homepage || null,
        pushedAt: r.pushed_at,
        readme: text,
      };
    }),
  );

  return {
    login: user.login,
    name: user.name,
    bio: user.bio,
    location: user.location,
    blog: user.blog || null,
    company: user.company,
    url: user.html_url,
    followers: user.followers,
    publicRepos: user.public_repos,
    createdAt: user.created_at,
    topLanguages: [...langCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([l]) => l),
    repos,
  };
}

/** Compact text block for the model prompt (and the no-AI fallback). */
export function githubToPromptText(p: GithubProfile): string {
  const lines = [
    `GitHub: ${p.url}`,
    p.name ? `Name: ${p.name}` : "",
    p.bio ? `Bio: ${p.bio}` : "",
    p.location ? `Location: ${p.location}` : "",
    p.company ? `Company: ${p.company}` : "",
    p.blog ? `Website: ${p.blog}` : "",
    `Public repos: ${p.publicRepos}, followers: ${p.followers}, on GitHub since ${p.createdAt.slice(0, 4)}`,
    p.topLanguages.length ? `Most used languages: ${p.topLanguages.join(", ")}` : "",
    "",
  ];
  for (const r of p.repos) {
    lines.push(
      `REPO ${r.name} (${r.url})`,
      r.description ? `  Description: ${r.description}` : "",
      r.languages.length ? `  Languages: ${r.languages.join(", ")}` : "",
      r.topics.length ? `  Topics: ${r.topics.join(", ")}` : "",
      `  Stars: ${r.stars}, forks: ${r.forks}, last push: ${r.pushedAt.slice(0, 10)}`,
      r.homepage ? `  Live: ${r.homepage}` : "",
      r.readme ? `  README excerpt: ${r.readme.replace(/\s+/g, " ").slice(0, 900)}` : "",
      "",
    );
  }
  return lines.filter((l) => l !== "").join("\n");
}

/** Deterministic PROJECTS section, used when no AI key is configured. */
export function githubProjectsSection(p: GithubProfile): string {
  const out = ["PROJECTS"];
  for (const r of p.repos.slice(0, 5)) {
    const tech = (r.languages.length ? r.languages : r.language ? [r.language] : []).slice(0, 4).join(", ");
    out.push(`${r.name}${tech ? ` — ${tech}` : ""} — ${r.url}`);
    const desc = r.description || r.readme.split("\n").find((l) => l.trim().length > 30)?.trim() || "";
    if (desc) out.push(`  - ${desc.trim().replace(/\.$/, "")}.`);
    if (r.stars >= 5) out.push(`  - ${r.stars} GitHub stars${r.forks ? `, ${r.forks} forks` : ""}.`);
  }
  return out.join("\n");
}
