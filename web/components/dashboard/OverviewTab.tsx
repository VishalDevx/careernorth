"use client";

import Link from "next/link";
import {
  ArrowRight,
  FileText,
  Search,
  Target,
  Layers,
  TrendingUp,
  Sparkles,
} from "lucide-react";
import { useDashboard } from "./Dashboard";
import ScoreRing from "./ScoreRing";
import { Heading, Card, EmptyState, VerdictBadge } from "./shared";
import type { Tab } from "./types";

export default function OverviewTab({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const { profile, parsed, baseReport, jobs, tracker, resumes } = useDashboard();

  const ranked = [...jobs].sort((a, b) => (b.fit?.score ?? 0) - (a.fit?.score ?? 0));
  const best = ranked[0] ?? null;
  const hasResume = Boolean(parsed && baseReport);

  const stats = [
    {
      label: "Resumes",
      value: resumes.length,
      action: () => onNavigate("resumes"),
    },
    {
      label: "Jobs found",
      value: jobs.length,
      action: () => onNavigate("jobs"),
    },
    {
      label: "Tracking",
      value: tracker.length,
      action: () => onNavigate("tracker"),
    },
  ];

  const statusCounts = {
    applied: tracker.filter((t) => t.status === "applied").length,
    interview: tracker.filter((t) => t.status === "interview").length,
    offer: tracker.filter((t) => t.status === "offer").length,
  };

  const topSkills = parsed?.skills.slice(0, 14) ?? [];

  return (
    <div>
      <Heading
        eyebrow="// overview"
        title={`Welcome back, ${profile.name.split(" ")[0] || "there"}`}
        sub={
          profile.targetRole
            ? `Your mission: land a ${profile.targetRole} role. Here's where you stand.`
            : "Complete your profile to get role-matched insights."
        }
      />

      {/* Stats row */}
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <button
            key={s.label}
            onClick={s.action}
            className="group flex items-center justify-between rounded-2xl border border-line bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:border-pulse/30 hover:shadow-[var(--shadow-card)]"
          >
            <div>
              <div className="font-display text-3xl font-bold tracking-tight">
                <span className="text-gradient">{s.value}</span>
              </div>
              <div className="mt-0.5 text-xs uppercase tracking-[0.16em] text-faint">{s.label}</div>
            </div>
            <ArrowRight className="h-4 w-4 text-faint transition-transform group-hover:translate-x-0.5 group-hover:text-pulse" />
          </button>
        ))}
      </div>

      {!hasResume ? (
        <div className="mt-6">
          <EmptyState
            title="Start with your resume"
            body="Drop a resume (or build one from scratch) to get your ATS score, job matches, and tailored applications."
            action={
              <button onClick={() => onNavigate("resumes")} className="btn-primary">
                <FileText className="h-4 w-4" /> Add a resume
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-6 grid gap-5 lg:grid-cols-[auto_1fr]">
          {/* Score */}
          <Card className="flex flex-col items-center">
            <ScoreRing value={baseReport!.total} />
            <div className="mt-4 w-full space-y-2">
              {(["keywords", "sections", "bullets"] as const).map((k) => {
                const c = baseReport!.breakdown[k];
                const pct = c.earned / c.max;
                return (
                  <div key={k}>
                    <div className="mb-1 flex justify-between text-[11px]">
                      <span className="capitalize text-slate2">{k}</span>
                      <span className="font-mono text-faint">{c.earned}/{c.max}</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-line">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-pulse to-north"
                        style={{ width: `${pct * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <div className="space-y-5">
            {/* Best match */}
            <Card>
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-pulse" />
                <p className="eyebrow">// best match right now</p>
              </div>
              {best ? (
                <div className="mt-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-display font-semibold text-ink">
                      {best.title ?? "Untitled role"}
                    </p>
                    {best.company && <span className="text-sm text-slate2">@ {best.company}</span>}
                    {best.fit && <VerdictBadge verdict={best.fit.verdict} />}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {best.fit?.matchedSkills.slice(0, 6).map((s) => (
                      <span key={s} className="rounded-md bg-pulse/10 px-2 py-1 font-mono text-[11px] text-pulse">
                        {s}
                      </span>
                    ))}
                    {best.fit?.keyGaps.slice(0, 3).map((s) => (
                      <span key={s} className="rounded-md bg-bg2 px-2 py-1 font-mono text-[11px] text-faint line-through">
                        {s}
                      </span>
                    ))}
                  </div>
                  <button
                    onClick={() => onNavigate("jobs")}
                    className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-pulse hover:underline"
                  >
                    Tailor this application <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="mt-3 flex flex-col items-start gap-3">
                  <p className="text-sm text-slate2">No jobs scored yet.</p>
                  <button onClick={() => onNavigate("jobs")} className="btn-primary">
                    <Search className="h-4 w-4" /> Find best-fit jobs
                  </button>
                </div>
              )}
            </Card>

            {/* Pipeline */}
            <Card>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-north" />
                <p className="eyebrow">// pipeline</p>
              </div>
              <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                {[
                  ["Applied", statusCounts.applied, "#3b82f6"],
                  ["Interviews", statusCounts.interview, "#2563eb"],
                  ["Offers", statusCounts.offer, "#16a34a"],
                ].map(([label, n, color]) => (
                  <div key={label as string} className="rounded-xl bg-bg2 py-3">
                    <div className="font-display text-2xl font-bold" style={{ color: color as string }}>
                      {n as number}
                    </div>
                    <div className="mt-0.5 text-[10px] uppercase tracking-widest text-faint">{label as string}</div>
                  </div>
                ))}
              </div>
              <button
                onClick={() => onNavigate("tracker")}
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-north hover:underline"
              >
                Open tracker <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </Card>

            {/* Skills */}
            <Card>
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-pulse" />
                <p className="eyebrow">// your stack</p>
              </div>
              {topSkills.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {topSkills.map((s) => (
                    <span key={s} className="rounded-md border border-line bg-bg2 px-2.5 py-1 font-mono text-[11px] text-ink">
                      {s}
                    </span>
                  ))}
                  {parsed!.skills.length > topSkills.length && (
                    <span className="px-2 py-1 font-mono text-[11px] text-faint">
                      +{parsed!.skills.length - topSkills.length} more
                    </span>
                  )}
                </div>
              ) : (
                <p className="mt-3 text-sm text-slate2">No skills recognized yet.</p>
              )}
            </Card>
          </div>
        </div>
      )}

      {/* Improvements teaser */}
      {baseReport && baseReport.improvements.length > 0 && (
        <Card className="mt-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-pulse" />
            <p className="eyebrow">// quick wins to raise your score</p>
          </div>
          <ul className="mt-3 grid gap-2 md:grid-cols-2">
            {baseReport.improvements.slice(0, 4).map((imp, i) => (
              <li key={imp} className="flex gap-2 text-sm text-slate2">
                <span className="font-mono text-xs text-pulse">{String(i + 1).padStart(2, "0")}</span>
                {imp}
              </li>
            ))}
          </ul>
          <Link href="/app" onClick={(e) => { e.preventDefault(); onNavigate("resumes"); }} className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-pulse hover:underline">
            Open resume details <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </Card>
      )}
    </div>
  );
}
