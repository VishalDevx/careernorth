"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Rocket,
  Loader2,
  Check,
  Sparkles,
  ExternalLink,
  Trash2,
  Target,
  Wand2,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { analyzeJobFit } from "@core/jobs/fit";
import { useDashboard } from "./Dashboard";
import { Heading, EmptyState, Card, VerdictBadge } from "./shared";
import ApplyKitModal from "./ApplyKitModal";
import { buildApplyKit } from "@/lib/kit";
import { saveApplyKit, listHistory } from "@/lib/history";
import { getDailyGoal, setDailyGoal } from "@/lib/user-store";
import type { LoadedJob, Tab } from "./types";
import type { TrackerStatus } from "@/lib/user-store";

const GOAL_OPTIONS = [5, 10, 15, 20, 25, 30];

const STATUS_LABELS: Record<TrackerStatus, string> = {
  saved: "Saved",
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

const APPLIED_STATUSES: TrackerStatus[] = ["applied", "interview", "offer"];

function isToday(ts: number): boolean {
  const d = new Date(ts);
  const now = new Date();
  return (
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate()
  );
}

export default function PipelineTab({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const {
    email,
    parsed,
    jobs,
    removeJob,
    setSelectedJobId,
    tracker,
    trackerFor,
    setJobStatus,
  } = useDashboard();

  const [kitJob, setKitJob] = useState<LoadedJob | null>(null);
  const [prepared, setPrepared] = useState<Set<string>>(new Set());
  const [preparing, setPreparing] = useState(false);
  const [prepDone, setPrepDone] = useState(0);
  const [bulkMsg, setBulkMsg] = useState<string | null>(null);
  const [goal, setGoal] = useState<number>(() => getDailyGoal(email));

  useEffect(() => setDailyGoal(email, goal), [email, goal]);

  useEffect(() => {
    listHistory(email).then(({ data }) => {
      setPrepared(new Set(data.map((k) => k.jobId).filter(Boolean) as string[]));
    });
  }, [email]);

  const sorted = useMemo(
    () => [...jobs].sort((a, b) => (b.fit?.score ?? 0) - (a.fit?.score ?? 0)),
    [jobs],
  );

  const scoredCount = sorted.filter((j) => Boolean(j.fit)).length;
  const kitReadyCount = sorted.filter((j) => prepared.has(j.id)).length;
  const appliedCount = tracker.filter((t) => APPLIED_STATUSES.includes(t.status)).length;
  const todayApplied = tracker.filter(
    (t) => APPLIED_STATUSES.includes(t.status) && isToday(t.updatedAt),
  ).length;

  const progress = Math.min(1, todayApplied / goal);

  const readyTargets = useMemo(
    () =>
      sorted.filter(
        (j) => j.fit && j.fit.score >= 65 && !prepared.has(j.id) && trackerFor(j.id)?.status !== "applied",
      ),
    [sorted, prepared, trackerFor],
  );

  const remaining = Math.max(0, goal - todayApplied);
  const prepareCount = Math.min(remaining, readyTargets.length);

  async function prepareNext() {
    if (!parsed) return;
    setPreparing(true);
    setBulkMsg(null);
    const targets = readyTargets.slice(0, Math.max(1, remaining));
    if (targets.length === 0) {
      setBulkMsg("Every strong-fit job already has a kit. Add more jobs to keep the pipeline moving.");
      setPreparing(false);
      return;
    }
    let done = 0;
    for (const j of targets) {
      const kit = buildApplyKit(parsed, j);
      await saveApplyKit(email, {
        jobId: j.id,
        jobTitle: j.title,
        company: j.company,
        url: j.url,
        fitScore: j.fit?.score ?? null,
        tailoredResume: kit.resumeText,
        coverLetter: kit.coverLetter,
        pitch: kit.pitch,
      });
      setPrepared((prev) => new Set(prev).add(j.id));
      done += 1;
      setPrepDone(done);
    }
    const names = targets.map((j) => j.title ?? "a role").slice(0, 3);
    setBulkMsg(
      `Prepared ${done} application kit${done > 1 ? "s" : ""} for ${names.join(", ")}${targets.length > 3 ? "…" : ""}. ` +
        "Open each kit, copy-paste into the portal, then mark it applied.",
    );
    setPreparing(false);
  }

  return (
    <div>
      <Heading
        eyebrow="// pipeline"
        title="Your applications machine"
        sub="Search jobs → check keywords → tailor the resume → apply. Set your daily target — the pipeline prepares exactly that many."
      />

      {/* Daily goal */}
      <div className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="eyebrow">// today&apos;s goal</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {GOAL_OPTIONS.map((g) => (
                <button
                  key={g}
                  onClick={() => setGoal(g)}
                  className={`rounded-md px-2 py-1 text-xs font-medium transition-colors ${
                    goal === g ? "bg-pulse/10 text-pulse" : "bg-bg2 text-faint hover:text-slate2"
                  }`}
                >
                  {g}
                </button>
              ))}
              <div className="flex items-center gap-1 rounded-md bg-bg2 px-1.5 py-0.5">
                <input
                  type="number"
                  min={1}
                  max={100}
                  value={goal}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (Number.isFinite(n) && n >= 1 && n <= 100) setGoal(Math.round(n));
                  }}
                  className="w-12 bg-transparent text-center font-mono text-xs text-ink outline-none"
                />
                <span className="text-[10px] uppercase tracking-widest text-faint">/day</span>
              </div>
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="font-mono text-xs text-faint">
              {todayApplied}/{goal} applications today
            </span>
            <span className="font-mono text-xs text-faint">
              {remaining > 0 ? `${remaining} to go` : "goal met"}
            </span>
          </div>
          <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-bg2">
            <div
              className="h-full rounded-full bg-gradient-to-r from-pulse to-north transition-all duration-500"
              style={{ width: `${Math.round(progress * 100)}%` }}
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button
              onClick={prepareNext}
              disabled={preparing || !parsed || prepareCount === 0}
              className="btn-primary gap-2 disabled:opacity-40"
            >
              {preparing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Preparing {prepDone}/{prepareCount}…
                </>
              ) : prepareCount === 0 ? (
                <>
                  <Check className="h-4 w-4" />
                  Goal reached — nice!
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4" />
                  Prepare {prepareCount} best-fit jobs
                </>
              )}
            </button>
            {!parsed && (
              <button onClick={() => onNavigate("resumes")} className="btn-ghost gap-1.5 text-xs">
                Add a resume first <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            <span className="text-xs text-slate2">
              Generates tailored resumes + cover letters and saves them to History.
            </span>
          </div>
          {bulkMsg && (
            <p className="mt-3 flex items-start gap-2 rounded-lg border border-[#16a34a]/25 bg-[#16a34a]/5 px-3 py-2 text-xs text-slate2">
              <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16a34a]" /> {bulkMsg}
            </p>
          )}
        </Card>

        <Card>
          <p className="eyebrow">// pipeline status</p>
          <div className="mt-4 space-y-3">
            {[
              ["Scored", scoredCount, "text-slate2"],
              ["Kit ready", kitReadyCount, "text-north"],
              ["Applied", appliedCount, "text-[#16a34a]"],
            ].map(([label, n, color]) => (
              <div key={label as string} className="flex items-center justify-between">
                <span className="text-sm text-slate2">{label as string}</span>
                <span className={`font-display text-xl font-bold ${color as string}`}>{n as number}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs leading-relaxed text-faint">
            Every kit is keyword-checked against your resume before you apply, so each application is
            your best shot.
          </p>
        </Card>
      </div>

      {/* Job list */}
      <div className="mt-8">
        <p className="eyebrow">// ranked by fit · keyword check</p>
        {sorted.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No jobs in the pipeline"
              body="Search or paste jobs in the Jobs tab to start scoring them against your resume."
              action={
                <button onClick={() => onNavigate("jobs")} className="btn-primary">
                  <Rocket className="h-4 w-4" /> Find jobs
                </button>
              }
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {sorted.map((j) => {
              const fit = j.fit;
              const tracked = trackerFor(j.id);
              const isPrepared = prepared.has(j.id);
              const isApplied = tracked && APPLIED_STATUSES.includes(tracked.status);

              let stage: { label: string; cls: string };
              if (isApplied) {
                stage = {
                  label: tracked?.status === "offer" ? "Offer" : tracked?.status === "interview" ? "Interview" : "Applied",
                  cls: "bg-[#16a34a]/10 text-[#16a34a]",
                };
              } else if (isPrepared) {
                stage = { label: "Kit ready", cls: "bg-north/10 text-north" };
              } else if (fit) {
                stage = { label: "Scored", cls: "bg-bg2 text-slate2" };
              } else {
                stage = { label: "Pending", cls: "bg-bg2 text-faint" };
              }

              const matched = fit ? Array.from(new Set(fit.matchedSkills)) : [];
              const missing = fit ? Array.from(new Set(fit.missingSkills)) : [];

              return (
                <div
                  key={j.id}
                  className="rounded-xl border border-line bg-card p-4 shadow-[var(--shadow-card)] transition-colors hover:border-pulse/25"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {j.title ?? "Untitled role"}
                        {j.company && (
                          <span className="ml-2 text-sm font-normal text-slate2">@ {j.company}</span>
                        )}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate2">
                        {j.description.slice(0, 180)}
                      </p>
                      <p className="mt-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-widest text-faint">
                        <span>{j.source}</span>
                        {j.url ? (
                          <a
                            href={j.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 normal-case text-north hover:underline"
                          >
                            {new URL(j.url).hostname}
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        ) : null}
                        <span
                          className={`rounded-md px-2 py-0.5 normal-case ${stage.cls}`}
                        >
                          {stage.label}
                        </span>
                      </p>
                    </div>

                    {fit && (
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="font-display text-2xl font-bold">
                            <span className={fit.score >= 65 ? "text-[#16a34a]" : "text-amber-600"}>
                              {fit.score}
                            </span>
                          </div>
                          <div className="text-[10px] uppercase tracking-widest text-faint">
                            {fit.score >= 65 ? "ready to apply" : "needs redesign"}
                          </div>
                        </div>
                        <VerdictBadge verdict={fit.verdict} />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {isPrepared ? (
                        <button
                          onClick={() => setKitJob(j)}
                          className="btn-primary gap-1.5 text-xs"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> Open kit
                        </button>
                      ) : fit ? (
                        <button
                          onClick={() => setKitJob(j)}
                          className="btn-ghost gap-1.5 text-xs"
                        >
                          <Sparkles className="h-3.5 w-3.5" /> Generate kit
                        </button>
                      ) : null}
                      {!isApplied && (
                        <button
                          onClick={() => setJobStatus(j.id, "applied")}
                          className="rounded-lg bg-[#16a34a]/10 px-3 py-1.5 text-xs font-semibold text-[#16a34a] transition-colors hover:bg-[#16a34a]/20"
                          title="Count toward today's goal"
                        >
                          <Check className="mr-1 inline h-3 w-3" />
                          Mark applied
                        </button>
                      )}
                      <select
                        value={tracked?.status ?? "saved"}
                        onChange={(e) => setJobStatus(j.id, e.target.value as TrackerStatus)}
                        className="rounded-lg border border-line bg-bg2 px-2 py-1.5 text-xs outline-none focus:border-pulse/50"
                        title="Move in tracker"
                      >
                        {(["saved", "applied", "interview", "offer", "rejected"] as const).map((s) => (
                          <option key={s} value={s}>
                            {STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => removeJob(j.id)}
                        className="text-faint transition-colors hover:text-pulse"
                        title="Remove"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Keyword check */}
                  {fit && (
                    <div className="mt-3 rounded-lg bg-bg2 p-3">
                      <div className="flex items-center gap-2 text-xs font-medium text-slate2">
                        <Target className="h-3.5 w-3.5 text-pulse" />
                        Keyword check · {matched.length} matched · {missing.length} missing
                        {fit.seniority.length > 0 && (
                          <span className="text-faint">· {fit.seniority.join(", ")}</span>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {matched.slice(0, 8).map((s) => (
                          <span
                            key={s}
                            className="rounded-md bg-[#16a34a]/10 px-2 py-0.5 font-mono text-[11px] text-[#16a34a]"
                          >
                            {s}
                          </span>
                        ))}
                        {missing.slice(0, 8).map((s) => (
                          <span
                            key={s}
                            className="rounded-md bg-amber-500/10 px-2 py-0.5 font-mono text-[11px] text-amber-600"
                          >
                            +{s}
                          </span>
                        ))}
                      </div>
                      {fit.score < 65 && (
                        <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate2">
                          <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-500" />
                          Missing {missing.length} of the required skills. Tailor your resume to this role —
                          the tailor tool mirrors the posting so these land on your resume.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Apply kit modal */}
      {kitJob && parsed && (
        <ApplyKitModal
          job={kitJob}
          parsed={parsed}
          email={email}
          onClose={() => setKitJob(null)}
          onOpenTailor={() => {
            setSelectedJobId(kitJob.id);
            onNavigate("jobs");
          }}
        />
      )}
    </div>
  );
}
