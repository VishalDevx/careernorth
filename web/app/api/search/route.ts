import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { API_SOURCES, LINK_PLATFORMS, searchJobs, type ApiSource } from "@core/jobs/sources";

export const dynamic = "force-dynamic";

/**
 * GET /api/search?q=react developer&sources=remotive,linkedin&location=India
 *
 * Returns scored-ready jobs from public job APIs plus deep links for boards
 * without an API (Naukri, Indeed, …) so the user can paste those descriptions.
 */
export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ jobs: [], error: "Sign in to search." }, { status: 401 });
  const ipLimit = rateLimit(`search:${clientIp(request.headers)}`, 60, 10 * 60_000);
  if (!ipLimit.ok) {
    return NextResponse.json({ error: "Too many searches. Wait a few minutes and try again." }, { status: 429, headers: { "Retry-After": String(ipLimit.retryAfter) } });
  }

  const params = request.nextUrl.searchParams;
  const q = (params.get("q") ?? "").trim().slice(0, 120);
  const location = (params.get("location") ?? "").trim().slice(0, 60);
  if (q.length < 2) {
    return NextResponse.json({ jobs: [], error: "Type a role or skill to search for." }, { status: 400 });
  }

  const requested = (params.get("sources") ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter((s): s is ApiSource => (API_SOURCES as readonly string[]).includes(s));

  const links = Object.entries(LINK_PLATFORMS).map(([id, p]) => ({
    id,
    label: p.label,
    url: p.url(q, location),
  }));

  try {
    const { jobs, sources } = await searchJobs(q, { sources: requested, location });
    const failed = sources.filter((s) => !s.ok);
    return NextResponse.json({
      jobs,
      sources,
      links,
      query: q,
      error:
        jobs.length === 0 && failed.length === sources.length
          ? "Every job board failed to respond. Check your internet connection and try again."
          : undefined,
    });
  } catch (err) {
    console.error("[search] failed", err);
    return NextResponse.json(
      { jobs: [], sources: [], links, error: "Search failed. Try again, or paste a job description instead." },
      { status: 500 },
    );
  }
}
