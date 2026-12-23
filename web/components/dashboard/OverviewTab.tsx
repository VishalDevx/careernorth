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
import AutopilotCard from "./AutopilotCard";
import ScoreRing from "./ScoreRing";
import { followUpDue, funnel } from "@core/tracker/followup";
import { Heading, Card, EmptyState, VerdictBadge } from "./shared";
import type { Tab } from "./types";
import { byFit } from "./rank";

export default function OverviewTab({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const { profile, parsed, baseReport, jobs, tracker, resumes } = useDashboard();

  const ranked = [...jobs].sort(byFit);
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

  // Cumulative: an offer also counts as an interview and an application.
  const f = funnel(tracker);
  const nudges = tracker.filter((t) => followUpDue(t)).length;

  const topSkills = parsed?.skills.slice(0, 14) ?? [];

  return (
    <div>
      <Heading
        eyebrow="Overview"
        title={`Welcome back, ${profile.name.split(" ")[0] || "there"}`}
        sub={
          profile.targetRole
            ? `Targeting ${profile.targetRole} roles. Here's where things stand.`
            : "Complete your profile to get role-matched insights."
        }
      />

      <AutopilotCard />

      {/* Stats row */}
      <div className="grid gap-4 sm:grid-cols-3">
        {stats.map((s) => (
          <button
            key={s.label}
            onClick={s.action}
            className="group flex items-center justify-between rounded-2xl border border-line bg-card p-4 text-left transition-all hover:border-pulse/30 hover:"
          >
            <div>
              <div className="font-serif text-[36px] leading-none">
                <span className="text-gradient">{s.value}</span>
              </div>
              <div className="mt-0.5 text-xs text-faint">{s.label}</div>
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
                        className="h-full rounded-full bg-pulse"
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
                <p className="eyebrow">Best match right now</p>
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
                      <span key={s} className="rounded-md bg-pulse/10 px-2 py-1 text-[12px] text-pulse">
                        {s}
                      </span>
                    ))}
                    {best.fit?.keyGaps.slice(0, 3).map((s) => (
                      <span key={s} className="rounded-md bg-bg2 px-2 py-1 text-[12px] text-faint line-through">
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
                <p className="eyebrow">Funnel</p>
                {f.applied > 0 && (
                  <span className="ml-auto font-mono text-[11px] text-slate2">{f.responseRate}% reach interview</span>
                )}
              </div>
              <div className="mt-4 space-y-2.5">
                {(
                  [
                    ["Applied", f.applied, "bg-ink"],
                    ["Interviews", f.interviews, "bg-pulse"],
                    ["Offers", f.offers, "bg-sun"],
                  ] as const
                ).map(([label, n, bar]) => (
                  <div key={label} className="grid grid-cols-[84px_1fr_32px] items-center gap-3">
                    <span className="text-[12.5px] text-slate2">{label}</span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-bg2">
                      <div
                        className={`h-full rounded-full ${bar} transition-[width] duration-700`}
                        style={{ width: `${f.applied ? Math.max(n ? 4 : 0, (n / f.applied) * 100) : 0}%` }}
                      />
                    </div>
                    <span className="text-right font-mono text-[13px] text-ink">{n}</span>
                  </div>
                ))}
              </div>
              {nudges > 0 && (
                <p className="mt-3 rounded-lg bg-pulse/10 px-3 py-2 text-[12.5px] text-ink">
                  {nudges} application{nudges > 1 ? "s are" : " is"} ready for a follow-up.
                </p>
              )}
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
                <p className="eyebrow">Your stack</p>
              </div>
              {topSkills.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {topSkills.map((s) => (
                    <span key={s} className="rounded-md border border-line bg-bg2 px-2.5 py-1 text-[12px] text-ink">
                      {s}
                    </span>
                  ))}
                  {parsed!.skills.length > topSkills.length && (
                    <span className="px-2 py-1 text-[12px] text-faint">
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
            <p className="eyebrow">Quick wins to raise your score</p>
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
