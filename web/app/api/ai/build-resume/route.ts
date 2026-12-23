import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { complete, extractJson, isLlmConfigured } from "@/lib/llm";
import { fetchGithubProfile, githubProjectsSection, githubToPromptText, type GithubProfile } from "@/lib/github-profile";

export const dynamic = "force-dynamic";
export const maxDuration = 180;

const SYSTEM = `You are a senior technical recruiter and professional resume writer.
You build ONE master resume for a candidate from up to three sources: their previous resume, their LinkedIn profile export, and their public GitHub profile.

Hard rules:
- Use only facts present in the sources. Never invent employers, titles, dates, degrees, certifications, metrics or skills.
- Where sources disagree on dates or titles, prefer LinkedIn, then the previous resume. Merge duplicates.
- GitHub repos become a PROJECTS section: pick the 3-5 that best show skill for the target role. Describe what each does and the stack, from its description and README only. Star counts may be mentioned if 10 or more.
- Skills: only ones shown in the sources (repo languages and README stacks count). Group them on 2-4 lines, e.g. "Languages: ...".
- Start every bullet with a strong action verb. Keep existing numbers; never make new ones up.
- ATS-friendly plain text: no tables, no markdown, no emojis. Section headings in UPPERCASE: SUMMARY, EXPERIENCE, PROJECTS, SKILLS, EDUCATION (plus CERTIFICATIONS etc. only if the sources have them).
- First lines: full name, then one contact line joined with " | " (email, phone, location, LinkedIn URL, GitHub URL, website), only the ones you have.
- Experience entries: "Title — Company — Mon YYYY – Mon YYYY" then bullets starting with "- ". Newest first.
- One page of content for under 5 years of experience, at most two pages otherwise.

Reply with ONLY a JSON object:
{
  "resume": string,
  "profile": {
    "name": string, "headline": string, "targetRole": string,
    "experience": "entry" | "mid" | "senior" | "lead",
    "location": string, "bio": string,
    "phone": string, "linkedin": string, "github": string, "portfolio": string,
    "yearsExperience": string
  },
  "notes": string[]
}
"headline": under 12 words. "bio": 2-3 sentences in first person. Empty string for anything unknown.
"targetRole": the user's stated target if given, otherwise the role the sources point to.
"notes": 2-5 short items telling the candidate what to check or add (e.g. "Add a metric to your Acme bullets").`;

interface BuildBody {
  github?: string;
  resume?: string;
  linkedin?: string;
  targetRole?: string;
  email?: string;
}

interface BuiltProfile {
  name: string;
  headline: string;
  targetRole: string;
  experience: "entry" | "mid" | "senior" | "lead";
  location: string;
  bio: string;
  phone: string;
  linkedin: string;
  github: string;
  portfolio: string;
  yearsExperience: string;
}

const recent = new Map<string, number[]>();
const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 10;

function clip(s: unknown, n: number): string {
  return String(s ?? "").slice(0, n).trim();
}

/** No-AI path: keep the previous resume (or LinkedIn text) and add GitHub projects and links. */
function fallback(body: BuildBody, gh: GithubProfile | null): { resume: string; profile: Partial<BuiltProfile> } {
  const base = clip(body.resume, 20000) || clip(body.linkedin, 20000);
  const parts: string[] = [];
  if (base) {
    parts.push(base);
  } else {
    const name = gh?.name || gh?.login || "";
    const contact = [body.email, gh?.location, gh?.url, gh?.blog].filter(Boolean).join(" | ");
    parts.push([name, contact].filter(Boolean).join("\n"));
    if (gh?.bio) parts.push(`SUMMARY\n${gh.bio}`);
  }
  if (gh && gh.repos.length && !/^\s*PROJECTS\s*$/im.test(base)) parts.push(githubProjectsSection(gh));
  if (gh && !base && gh.topLanguages.length) parts.push(`SKILLS\nLanguages: ${gh.topLanguages.join(", ")}`);
  return {
    resume: parts.join("\n\n").trim(),
    profile: {
      name: gh?.name ?? "",
      location: gh?.location ?? "",
      bio: gh?.bio ?? "",
      github: gh?.url ?? "",
      portfolio: gh?.blog ?? "",
      targetRole: clip(body.targetRole, 120),
    },
  };
}

export async function POST(request: NextRequest) {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  const ipLimit = rateLimit(`ai-build:${clientIp(request.headers)}`, 15, 60 * 60_000);
  if (!ipLimit.ok) {
    return NextResponse.json({ error: "Too many resume builds from this network. Try again later." }, { status: 429, headers: { "Retry-After": String(ipLimit.retryAfter) } });
  }

  let body: BuildBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const resume = clip(body.resume, 20000);
  const linkedin = clip(body.linkedin, 20000);
  const githubInput = clip(body.github, 200);
  if (!githubInput && resume.length < 80 && linkedin.length < 80) {
    return NextResponse.json(
      { error: "Give at least one source: your GitHub username, an old resume, or your LinkedIn PDF." },
      { status: 400 },
    );
  }

  const now = Date.now();
  const hits = (recent.get(email) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) {
    return NextResponse.json({ error: "Hourly limit for resume builds reached. Try again later." }, { status: 429 });
  }
  hits.push(now);
  recent.set(email, hits);

  const warnings: string[] = [];
  let gh: GithubProfile | null = null;
  if (githubInput) {
    try {
      gh = await fetchGithubProfile(githubInput);
    } catch (err) {
      warnings.push(`GitHub: ${err instanceof Error ? err.message : "couldn't be read"}`);
    }
  }
  if (!gh && resume.length < 80 && linkedin.length < 80) {
    return NextResponse.json({ error: warnings[0] ?? "Nothing to build from." }, { status: 422 });
  }

  const sources = { github: !!gh, resume: resume.length >= 80, linkedin: linkedin.length >= 80 };

  if (!isLlmConfigured()) {
    const out = fallback({ ...body, email }, gh);
    warnings.push("No AI key is configured, so the resume was assembled without rewriting. Add ANTHROPIC_API_KEY to web/.env for a full rewrite.");
    return NextResponse.json({ ...out, notes: [], warnings, sources, ai: false });
  }

  const user = [
    `ACCOUNT EMAIL: ${email}`,
    body.targetRole ? `TARGET ROLE (stated by the candidate): ${clip(body.targetRole, 120)}` : "",
    "",
    "=== PREVIOUS RESUME ===",
    resume || "(not provided)",
    "",
    "=== LINKEDIN PROFILE EXPORT ===",
    linkedin || "(not provided)",
    "",
    "=== GITHUB ===",
    gh ? githubToPromptText(gh) : "(not provided)",
  ]
    .filter((l) => l !== "")
    .join("\n");

  try {
    const text = await complete(SYSTEM, user, 6000, 170_000);
    const out = extractJson<{ resume?: string; profile?: Partial<BuiltProfile>; notes?: string[] }>(text);
    if (!out?.resume || out.resume.trim().length < 80) {
      return NextResponse.json({ error: "The AI reply couldn't be read. Try again." }, { status: 502 });
    }
    const p = out.profile ?? {};
    const level = ["entry", "mid", "senior", "lead"].includes(String(p.experience)) ? p.experience : undefined;
    return NextResponse.json({
      resume: out.resume.trim(),
      profile: {
        name: clip(p.name, 120),
        headline: clip(p.headline, 160),
        targetRole: clip(body.targetRole, 120) || clip(p.targetRole, 120),
        experience: level,
        location: clip(p.location, 120),
        bio: clip(p.bio, 800),
        phone: clip(p.phone, 40),
        linkedin: clip(p.linkedin, 200),
        github: clip(p.github, 200) || gh?.url || "",
        portfolio: clip(p.portfolio, 200),
        yearsExperience: clip(p.yearsExperience, 10),
      },
      notes: Array.isArray(out.notes) ? out.notes.slice(0, 6).map(String) : [],
      warnings,
      sources,
      ai: true,
    });
  } catch (err) {
    console.error("[ai] build-resume failed", err);
    const out = fallback({ ...body, email }, gh);
    warnings.push("The AI provider didn't respond, so the resume was assembled without rewriting.");
    return NextResponse.json({ ...out, notes: [], warnings, sources, ai: false });
  }
}
