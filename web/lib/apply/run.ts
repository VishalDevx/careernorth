import type { ParsedResume } from "@core/resume/parser";
import type { JobPosting } from "@core/jobs/fit";
import { prepareApplication } from "@core/apply/pipeline";
import { discoverJobs } from "./discover";
import { submitApplication } from "./submit";
import { profileDir } from "./profile";

export { profileDir } from "./profile";

export type ApplyJobStatus =
  | "queued"
  | "tailoring"
  | "applying"
  | "applied"
  | "skipped"
  | "failed"
  | "needs-review";

export interface ApplyJobProgress {
  id: string;
  title?: string;
  company?: string;
  url?: string;
  source: string;
  status: ApplyJobStatus;
  atsScore?: number;
  message: string;
  resumeText?: string;
  coverLetter?: string;
  screenshot?: string;
}

export type ApplyMode = "automated" | "guided";

export interface ApplyRun {
  runId: string;
  email: string;
  status: "running" | "done" | "error";
  mode: ApplyMode;
  target: number;
  minAts: number;
  query: string;
  platforms: string[];
  created: number;
  jobs: ApplyJobProgress[];
  summary: {
    discovered: number;
    applied: number;
    needsReview: number;
    skipped: number;
    failed: number;
  };
  error?: string;
}

const runs = new Map<string, ApplyRun>();

export function storeRun(run: ApplyRun) {
  runs.set(run.runId, run);
}

export function getRun(runId: string): ApplyRun | undefined {
  return runs.get(runId);
}

export function pruneRuns(email: string) {
  for (const [id, r] of runs) {
    if (r.email === email && Date.now() - r.created > 2 * 60 * 60 * 1000) runs.delete(id);
  }
}

function jobPosting(d: { title?: string; company?: string; url?: string; description: string }): JobPosting {
  return { title: d.title, company: d.company, url: d.url, description: d.description };
}

export async function executeRun(
  run: ApplyRun,
  resume: ParsedResume,
  profile: string,
): Promise<void> {
  const target = run.target;
  const minAts = run.minAts;
  const cap = target * 3 + 8;
  run.jobs = [];
  try {
    const discovered = await discoverJobs(run.query, run.platforms, cap);
    run.summary.discovered = discovered.length;
    if (discovered.length === 0) {
      run.status = "done";
      run.error = "No jobs found — try a different query or connect more platforms.";
      return;
    }

    for (const d of discovered) {
      const progressed = run.jobs.filter((j) => j.status === "applied" || j.status === "needs-review").length;
      if (progressed >= target) break;

      const prog: ApplyJobProgress = {
        id: `job-${run.runId}-${run.jobs.length}`,
        title: d.title,
        company: d.company,
        url: d.url,
        source: d.source,
        status: "queued",
        message: "",
      };
      run.jobs.push(prog);

      prog.status = "tailoring";
      prog.message = "Tailoring resume & gating on ATS…";
      const prepared = await prepareApplication(resume, jobPosting(d), { minAts });
      prog.atsScore = prepared.atsScore;
      if (!prepared.ready) {
        prog.status = "skipped";
        prog.message = `ATS ${prepared.atsScore}/100 < ${minAts} — skipped. ${prepared.notes[prepared.notes.length - 1] ?? ""}`;
        continue;
      }
      prog.resumeText = prepared.resumeText;
      prog.coverLetter = prepared.coverLetter;

      if (run.mode === "guided") {
        prog.status = "needs-review";
        prog.message = `ATS ${prepared.atsScore}/100 — kit ready, review & submit manually.`;
        continue;
      }

      prog.status = "applying";
      prog.message = `ATS ${prepared.atsScore}/100 — submitting…`;
      const result = await submitApplication(jobPosting(d), {
        resumeText: prepared.resumeText,
        coverLetter: prepared.coverLetter,
        profileDir: profile,
        source: d.source,
      });
      prog.status = result.status;
      prog.message = result.message;
      if (result.screenshot) prog.screenshot = result.screenshot;
    }

    run.summary.applied = run.jobs.filter((j) => j.status === "applied").length;
    run.summary.needsReview = run.jobs.filter((j) => j.status === "needs-review").length;
    run.summary.skipped = run.jobs.filter((j) => j.status === "skipped").length;
    run.summary.failed = run.jobs.filter((j) => j.status === "failed").length;
    run.status = "done";
  } catch (err) {
    run.status = "error";
    run.error = err instanceof Error ? err.message : "Auto-apply run failed.";
  }
}

export function newRunId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
