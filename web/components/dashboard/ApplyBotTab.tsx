"use client";

import { useEffect, useRef, useState } from "react";
import {
  Rocket,
  Loader2,
  KeyRound,
  ExternalLink,
  Check,
  SkipForward,
  CircleAlert,
  AlertTriangle,
  Eye,
  Save,
  Wand2,
} from "lucide-react";
import { useDashboard } from "./Dashboard";
import { Heading, EmptyState, Card } from "./shared";
import { saveApplyKit } from "@/lib/history";
import type { LoadedJob } from "./types";

type JobStatus =
  | "queued"
  | "tailoring"
  | "applying"
  | "applied"
  | "skipped"
  | "failed"
  | "needs-review";

interface RunJob {
  id: string;
  title?: string;
  company?: string;
  url?: string;
  source: string;
  status: JobStatus;
  atsScore?: number;
  message: string;
  resumeText?: string;
  coverLetter?: string;
  screenshot?: string;
}

interface ApplyRun {
  runId: string;
  status: "running" | "done" | "error";
  mode: "automated" | "guided";
  target: number;
  minAts: number;
  query: string;
  platforms: string[];
  jobs: RunJob[];
  summary: { discovered: number; applied: number; needsReview: number; skipped: number; failed: number };
  error?: string;
}

interface Config {
  llmConfigured: boolean;
  provider: string | null;
  profileExists: boolean;
  platforms: string[];
}

const ALL_PLATFORMS = [
  "linkedin",
  "naukri",
  "indeed",
  "cutshort",
  "wellfound",
  "instahyre",
  "ycombinator",
  "remoteok",
  "flexjobs",
  "hired",
  "google",
] as const;

const STATUS_STYLE: Record<JobStatus, { label: string; cls: string }> = {
  queued: { label: "Queued", cls: "bg-bg2 text-faint" },
  tailoring: { label: "Tailoring", cls: "bg-pulse/10 text-pulse" },
  applying: { label: "Submitting", cls: "bg-pulse/10 text-pulse" },
  applied: { label: "Applied", cls: "bg-[#16a34a]/10 text-[#16a34a]" },
  skipped: { label: "Skipped", cls: "bg-bg2 text-faint" },
  failed: { label: "Failed", cls: "bg-cyber/10 text-cyber" },
  "needs-review": { label: "Review", cls: "bg-amber-500/10 text-amber-600" },
};

export default function ApplyBotTab() {
  const { email, parsed, activeResume, addJobs, setJobStatus } = useDashboard();
  const [query, setQuery] = useState("");
  const [target, setTarget] = useState(5);
  const [minAts, setMinAts] = useState(80);
  const [mode, setMode] = useState<"automated" | "guided">("automated");
  const [platforms, setPlatforms] = useState<Set<string>>(
    () => new Set(["linkedin", "naukri", "indeed"]),
  );
  const [config, setConfig] = useState<Config | null>(null);
  const [run, setRun] = useState<ApplyRun | null>(null);
  const [starting, setStarting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [connectMsg, setConnectMsg] = useState<string | null>(null);
  const [preview, setPreview] = useState<RunJob | null>(null);
  const [sessions, setSessions] = useState<Record<string, boolean | undefined>>({});
  const [checking, setChecking] = useState(false);
  const pollRef = useRef<number | null>(null);

  useEffect(() => {
    fetch("/api/apply/config")
      .then((r) => r.json())
      .then((d) => setConfig(d))
      .catch(() => setConfig(null));
  }, []);

  useEffect(() => {
    if (!run || run.status !== "running") return;
    pollRef.current = window.setInterval(async () => {
      try {
        const res = await fetch(`/api/apply/run?runId=${run.runId}`);
        if (!res.ok) return;
        const next = (await res.json()) as ApplyRun;
        setRun(next);
        if (next.status !== "running" && pollRef.current) {
          window.clearInterval(pollRef.current);
          pollRef.current = null;
        }
      } catch {
        /* transient poll failure */
      }
    }, 2000);
    return () => {
      if (pollRef.current) {
        window.clearInterval(pollRef.current);
        pollRef.current = null;
      }
    };
  }, [run?.runId, run?.status]);

  function togglePlatform(p: string) {
    setPlatforms((prev) => {
      const next = new Set(prev);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      return next;
    });
  }

  async function start() {
    if (!query.trim() || !parsed || !activeResume) return;
    setStarting(true);
    setRun(null);
    try {
      const res = await fetch("/api/apply/run", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: query.trim(),
          resumeText: activeResume.text,
          target,
          minAts,
          platforms: Array.from(platforms),
          mode,
        }),
      });
      const data = (await res.json()) as { runId?: string; error?: string };
      if (!res.ok || !data.runId) throw new Error(data.error ?? "Could not start the run.");
      const initial: ApplyRun = {
        runId: data.runId,
        status: "running",
        mode,
        target,
        minAts,
        query: query.trim(),
        platforms: Array.from(platforms),
        jobs: [],
        summary: { discovered: 0, applied: 0, needsReview: 0, skipped: 0, failed: 0 },
      };
      setRun(initial);
    } catch (err) {
      setRun({
        runId: "error",
        status: "error",
        mode,
        target,
        minAts,
        query: query.trim(),
        platforms: [],
        jobs: [],
        summary: { discovered: 0, applied: 0, needsReview: 0, skipped: 0, failed: 0 },
        error: err instanceof Error ? err.message : "Could not start the run.",
      });
    } finally {
      setStarting(false);
    }
  }

  async function connect(platform: string) {
    setConnectMsg(`Opening ${platform} sign-in…`);
    try {
      await fetch("/api/apply/connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ platform }),
      });
      setConnectMsg(`Sign in to ${platform} in the window that just opened — it closes automatically once your session is saved.`);
    } catch {
      setConnectMsg(`Could not open ${platform} sign-in (headless server?).`);
    }
    setTimeout(() => setConnectMsg(null), 10000);
  }

  async function verifySession(platform: string): Promise<void> {
    const res = await fetch(`/api/apply/check?platform=${platform}`).catch(() => null);
    const data = res ? ((await res.json()) as { signedIn?: boolean }) : null;
    setSessions((prev) => ({
      ...prev,
      [platform]: data?.signedIn ?? false,
    }));
  }

  async function verifyAll() {
    setChecking(true);
    try {
      for (const p of ALL_PLATFORMS.filter((x) => x !== "google")) {
        await verifySession(p);
      }
    } finally {
      setChecking(false);
    }
  }

  async function saveKits() {
    if (!run) return;
    setSaving(true);
    const prepared = run.jobs.filter((j) => j.resumeText && (j.status === "applied" || j.status === "needs-review"));
    for (const j of prepared) {
      await saveApplyKit(email, {
        jobId: j.id,
        jobTitle: j.title,
        company: j.company,
        url: j.url,
        fitScore: j.atsScore,
        tailoredResume: j.resumeText!,
        coverLetter: j.coverLetter ?? "",
        pitch: "",
      });
      if (j.status === "applied") setJobStatus(j.id, "applied");
      const loaded: LoadedJob = {
        id: j.id,
        title: j.title,
        company: j.company,
        url: j.url,
        description: j.resumeText ?? "",
        source: j.source,
      };
      addJobs([loaded]);
    }
    setSaving(false);
  }

  const running = run?.status === "running";

  const inputCls =
    "w-full rounded-lg border border-line bg-bg2 px-3 py-2.5 text-sm outline-none placeholder:text-faint focus:border-pulse/50";

  return (
    <div>
      <Heading
        eyebrow="// auto apply"
        title="Auto-apply across platforms"
        sub="Tell it how many jobs to apply to. It finds postings, tailors your resume to each one, blocks anything below your ATS score, and submits."
      />

      {!parsed ? (
        <EmptyState
          title="Add a resume first"
          body="Auto-apply needs your active resume — upload or build one in the Resumes tab."
        />
      ) : (
        <>
          {/* Status strip */}
          <div className="mb-5 flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 ${
                config?.llmConfigured
                  ? "border-[#16a34a]/25 bg-[#16a34a]/5 text-[#16a34a]"
                  : "border-amber-500/25 bg-amber-500/5 text-amber-600"
              }`}
            >
              <KeyRound className="h-3 w-3" />
              {config?.llmConfigured
                ? `${config.provider === "openrouter" ? "OpenRouter" : config.provider === "groq" ? "Groq" : config.provider === "openai" ? "OpenAI" : "Anthropic"} LLM connected — resumes rewritten per job`
                : "No LLM key — deterministic tailoring only (weak matches will be skipped)"}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 ${
                config?.profileExists
                  ? "border-[#16a34a]/25 bg-[#16a34a]/5 text-[#16a34a]"
                  : "border-line bg-bg2 text-faint"
              }`}
            >
              <ExternalLink className="h-3 w-3" />
              {config?.profileExists ? "Platforms connected" : "Connect platforms below to auto-submit"}
            </span>
          </div>

          {/* Controls */}
          <div className="grid gap-5 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <p className="eyebrow">// targets</p>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="e.g. senior backend engineer remote"
                className={`${inputCls} mt-3`}
              />
              <div className="mt-3 grid grid-cols-3 gap-3">
                <label className="block text-[11px] uppercase tracking-widest text-faint">
                  Apply to
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={target}
                    onChange={(e) => setTarget(Number(e.target.value))}
                    className={`${inputCls} mt-1`}
                  />
                </label>
                <label className="block text-[11px] uppercase tracking-widest text-faint">
                  Min ATS
                  <input
                    type="number"
                    min={50}
                    max={100}
                    value={minAts}
                    onChange={(e) => setMinAts(Number(e.target.value))}
                    className={`${inputCls} mt-1`}
                  />
                </label>
                <label className="block text-[11px] uppercase tracking-widest text-faint">
                  Mode
                  <select
                    value={mode}
                    onChange={(e) => setMode(e.target.value as "automated" | "guided")}
                    className={`${inputCls} mt-1`}
                  >
                    <option value="automated">Automated</option>
                    <option value="guided">Review each</option>
                  </select>
                </label>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {ALL_PLATFORMS.map((p) => (
                  <button
                    key={p}
                    onClick={() => togglePlatform(p)}
                    className={`rounded-md px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide transition-colors ${
                      platforms.has(p)
                        ? "bg-pulse/10 text-pulse"
                        : "bg-bg2 text-faint hover:text-slate2"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
              <button
                onClick={start}
                disabled={starting || running || !query.trim()}
                className="btn-primary mt-4 gap-2 disabled:opacity-40"
              >
                {starting || running ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Rocket className="h-4 w-4" />
                )}
                {running ? "Applying…" : starting ? "Starting…" : `Apply to ${target || 5} jobs`}
              </button>
              {connectMsg && <p className="mt-3 text-xs text-north">{connectMsg}</p>}
            </Card>

            {/* Connect platforms */}
            <Card>
              <p className="eyebrow">// connect platforms</p>
              <p className="mt-1 text-xs text-slate2">
                Sign in once in the window that opens — the bot reuses that session for every apply,
                no re-login asked per job.
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {ALL_PLATFORMS.filter((p) => p !== "google").map((p) => (
                  <button
                    key={p}
                    onClick={() => connect(p)}
                    className="inline-flex items-center gap-1.5 rounded-md border border-line bg-bg2 px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide text-slate2 transition-colors hover:border-pulse/50 hover:text-ink"
                  >
                    {sessions[p] === true && <span className="h-1.5 w-1.5 rounded-full bg-[#16a34a]" />}
                    {sessions[p] === false && <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />}
                    {p}
                  </button>
                ))}
              </div>
              <button
                onClick={verifyAll}
                disabled={checking}
                className="mt-3 rounded-md border border-line px-2.5 py-1 font-mono text-[11px] uppercase tracking-wide text-slate2 transition-colors hover:border-pulse/50 hover:text-ink disabled:opacity-50"
              >
                {checking ? "Checking sessions…" : "Verify saved sessions"}
              </button>
              <p className="mt-2 text-[11px] text-faint">
                Green dot = signed in & saved; amber = not signed in yet.
              </p>
            </Card>
          </div>

          {/* Run status */}
          {run && (
            <div className="mt-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="eyebrow">// run progress · {run.query}</p>
                {running && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-pulse">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> working…
                  </span>
                )}
              </div>

              {run.error && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-sm text-slate2">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <p>{run.error}</p>
                </div>
              )}

              {(run.jobs.length > 0 || run.status !== "running") && (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {(
                    [
                      ["Discovered", run.summary.discovered],
                      ["Applied", run.summary.applied],
                      ["Review", run.summary.needsReview],
                      ["Skipped", run.summary.skipped],
                      ["Failed", run.summary.failed],
                    ] as const
                  ).map(([label, n]) => (
                    <div key={label} className="rounded-xl border border-line bg-card px-3 py-2 text-center">
                      <div className="font-display text-2xl font-bold text-ink">{n}</div>
                      <div className="text-[10px] uppercase tracking-widest text-faint">{label}</div>
                    </div>
                  ))}
                </div>
              )}

              {run.jobs.length === 0 && !running && run.status !== "error" ? (
                <div className="mt-4">
                  <EmptyState
                    title="No jobs processed yet"
                    body="Set your targets above and hit the apply button to begin."
                  />
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {run.jobs.map((j) => {
                    const st = STATUS_STYLE[j.status];
                    return (
                      <div key={j.id} className="rounded-xl border border-line bg-card p-4">
                        <div className="flex flex-wrap items-center gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">
                              {j.title ?? "Untitled role"}
                              {j.company && (
                                <span className="ml-2 text-sm font-normal text-slate2">
                                  @ {j.company}
                                </span>
                              )}
                            </p>
                            <p className="mt-0.5 text-xs text-slate2">{j.message}</p>
                            <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-faint">
                              {j.source}
                              {j.url ? (
                                <a
                                  href={j.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="ml-2 inline-flex items-center gap-1 normal-case text-north hover:underline"
                                >
                                  open posting <ExternalLink className="h-2.5 w-2.5" />
                                </a>
                              ) : null}
                            </p>
                          </div>
                          {j.atsScore !== undefined && (
                            <div
                              className={`font-display text-2xl font-bold ${
                                j.atsScore >= minAts ? "text-[#16a34a]" : "text-amber-600"
                              }`}
                            >
                              {j.atsScore}
                            </div>
                          )}
                          <span className={`rounded-md px-2 py-1 text-xs font-medium ${st.cls}`}>
                            {st.label}
                          </span>
                          {j.screenshot && (
                            <button
                              onClick={() => setPreview(j)}
                              className="btn-ghost gap-1.5 text-xs"
                              title="See screenshot"
                            >
                              <Eye className="h-3.5 w-3.5" /> See
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {run.status === "done" && (
                <div className="mt-5 flex flex-wrap gap-2">
                  <button onClick={saveKits} disabled={saving} className="btn-primary gap-2">
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4" />
                    )}
                    Save kits &amp; mark applied in tracker
                  </button>
                  <button
                    onClick={() => setRun(null)}
                    className="btn-ghost gap-1.5 text-xs"
                  >
                    <SkipForward className="h-3.5 w-3.5" /> New run
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Screenshot preview */}
      {preview && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"
          onClick={() => setPreview(null)}
        >
          <div
            className="max-h-full w-full max-w-2xl overflow-auto rounded-2xl border border-line bg-card p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <p className="font-medium">{preview.title ?? "Application"}</p>
              <button onClick={() => setPreview(null)} className="text-faint hover:text-ink">
                ✕
              </button>
            </div>
            <p className="mt-1 text-xs text-slate2">{preview.message}</p>
            <img
              src={`data:image/jpeg;base64,${preview.screenshot}`}
              alt="Submission screenshot"
              className="mt-3 w-full rounded-lg border border-line"
            />
            <div className="mt-3 flex items-start gap-2 rounded-lg bg-bg2 p-3 text-xs text-slate2">
              <Wand2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-pulse" />
              <p>
                The bot uploads your tailored resume as a PDF, pastes your cover letter, and steps
                through the form. Platforms that resist automation (CAPTCHAs, external ATS) are
                marked <span className="text-amber-600">Review</span> so you can finish by hand.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
