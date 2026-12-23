"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { analyzeJobFit } from "@core/jobs/fit";
import type { ParsedResume } from "@core/resume/parser";
import { buildApplyKit } from "@/lib/kit";
import { candidateConstraints } from "@/lib/candidate";
import { saveApplyKit } from "@/lib/history";
import type { TrackerEntry, UserProfile } from "@/lib/user-store";
import type { LoadedJob } from "./types";

/**
 * Autopilot: search every board for the target role, rank the results against
 * the active resume, write a tailored kit (AI when configured) for the best
 * fits and put them in the tracker as "saved", ready to submit.
 * Runs on its own when the dashboard is open and the last run is older than
 * the chosen interval. It never submits an application.
 */

export interface AutopilotSettings {
  enabled: boolean;
  /** Kits to prepare per run. */
  perRun: number;
  /** Minimum fit score (0-100) for a job to get a kit. */
  minFit: number;
  /** Use the AI rewrite for kits when an API key is configured. */
  useAi: boolean;
  /** Hours between automatic runs. */
  everyHours: number;
  /** Extra search terms, comma separated, beyond the target role. */
  extraQueries: string;
}

export interface AutopilotReadyJob {
  id: string;
  title?: string;
  company?: string;
  score: number;
  url?: string;
  applyUrl?: string;
  applyType?: "direct" | "board";
  ai: boolean;
}

export interface AutopilotRun {
  at: number;
  found: number;
  fresh: number;
  ready: AutopilotReadyJob[];
  errors: string[];
}

export interface AutopilotState {
  settings: AutopilotSettings;
  setSettings: (patch: Partial<AutopilotSettings>) => void;
  running: boolean;
  step: string;
  lastRun: AutopilotRun | null;
  nextRunAt: number | null;
  blocker: string | null;
  run: () => Promise<void>;
}

const DEFAULTS: AutopilotSettings = {
  enabled: true,
  perRun: 5,
  minFit: 60,
  useAi: true,
  everyHours: 12,
  extraQueries: "",
};

function k(email: string, name: string) {
  return `cn:${email.replace(/[^a-z0-9@._-]/gi, "").toLowerCase()}:autopilot:${name}`;
}
function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? ({ ...fallback, ...JSON.parse(raw) } as T) : fallback;
  } catch {
    return fallback;
  }
}
function readList(key: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(v) ? v.map(String) : [];
  } catch {
    return [];
  }
}

interface Deps {
  email: string;
  profile: UserProfile;
  parsed: ParsedResume | null;
  rawJobs: LoadedJob[];
  tracker: TrackerEntry[];
  /** False until the workspace (local or synced) has loaded. */
  ready: boolean;
  addJobs: (list: LoadedJob[]) => void;
  upsertTracker: (jobId: string, patch: Partial<TrackerEntry>) => void;
}

async function aiKit(resume: string, job: LoadedJob) {
  const res = await fetch("/api/ai/tailor", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      resume,
      job: { title: job.title, company: job.company, description: job.description },
      missingSkills: job.fit?.missingSkills ?? [],
    }),
  });
  if (!res.ok) throw new Error(`AI ${res.status}`);
  const d = (await res.json()) as { resume?: string; coverLetter?: string; pitch?: string };
  if (!d.resume || !d.coverLetter) throw new Error("AI reply empty");
  return { resume: d.resume, coverLetter: d.coverLetter, pitch: d.pitch ?? "" };
}

export function useAutopilot(deps: Deps): AutopilotState {
  const { email } = deps;
  const [settings, setSettingsState] = useState<AutopilotSettings>(() => read(k(email, "settings"), DEFAULTS));
  const [lastRun, setLastRun] = useState<AutopilotRun | null>(() => {
    const r = read<AutopilotRun | null>(k(email, "last"), null);
    return r && typeof r.at === "number" ? r : null;
  });
  const [running, setRunning] = useState(false);
  const [step, setStep] = useState("");
  const [aiEnabled, setAiEnabled] = useState<boolean | null>(null);
  const runningRef = useRef(false);
  const depsRef = useRef(deps);
  depsRef.current = deps;

  useEffect(() => localStorage.setItem(k(email, "settings"), JSON.stringify(settings)), [email, settings]);

  useEffect(() => {
    fetch("/api/ai/tailor")
      .then((r) => r.json())
      .then((d: { enabled?: boolean }) => setAiEnabled(Boolean(d.enabled)))
      .catch(() => setAiEnabled(false));
  }, []);

  const setSettings = useCallback((patch: Partial<AutopilotSettings>) => {
    setSettingsState((prev) => ({ ...prev, ...patch }));
  }, []);

  const query = (deps.profile.targetRole || deps.profile.headline).trim();
  const blocker = !deps.parsed
    ? "Add a resume first (Resumes tab, or Build my resume)."
    : !query
      ? "Set a target role in your Profile."
      : null;

  const run = useCallback(async () => {
    const d = depsRef.current;
    if (runningRef.current || !d.parsed) return;
    const roleQuery = (d.profile.targetRole || d.profile.headline).trim();
    if (!roleQuery) return;
    runningRef.current = true;
    setRunning(true);
    const errors: string[] = [];
    const parsed = d.parsed;

    try {
      // 1. Search
      const queries = [roleQuery, ...settings.extraQueries.split(",").map((s) => s.trim())]
        .filter((q, i, a) => q.length >= 2 && a.indexOf(q) === i)
        .slice(0, 4);
      const wantsOffice = d.profile.workModes.some((m) => m !== "remote");
      const location = wantsOffice ? d.profile.location.trim() : "";
      const found: LoadedJob[] = [];
      for (const q of queries) {
        setStep(`Searching job boards for "${q}"…`);
        try {
          const params = new URLSearchParams({ q });
          if (location) params.set("location", location);
          const res = await fetch(`/api/search?${params}`);
          const data = (await res.json().catch(() => ({}))) as { jobs?: LoadedJob[]; error?: string };
          if (data.error && !data.jobs?.length) errors.push(data.error);
          found.push(...(data.jobs ?? []));
        } catch {
          errors.push(`Search for "${q}" failed.`);
        }
      }
      const known = new Set(d.rawJobs.map((j) => j.id));
      const uniq = new Map<string, LoadedJob>();
      for (const j of found) if (!uniq.has(j.id)) uniq.set(j.id, j);
      const fresh = [...uniq.values()].filter((j) => !known.has(j.id));
      if (fresh.length) d.addJobs(fresh.map((j) => ({ ...j, addedAt: Date.now() })));

      // 2. Rank everything not yet handled
      setStep("Ranking jobs against your resume…");
      const kitted = new Set(readList(k(email, "kitted")));
      const tracked = new Set(d.tracker.map((t) => t.jobId));
      const pool = [...d.rawJobs, ...fresh]
        .filter((j) => !kitted.has(j.id) && !tracked.has(j.id) && (j.description ?? "").length > 80)
        .map((j) => ({
          ...j,
          fit: analyzeJobFit(parsed, { title: j.title, company: j.company, description: j.description }, candidateConstraints(d.profile)),
        }))
        // Never prepare an application the posting rules you out of.
        .filter((j) => !j.fit.blocked && j.fit.score >= settings.minFit)
        .sort((a, b) => b.fit.score - a.fit.score)
        .slice(0, settings.perRun);

      // 3. Prepare kits
      const ready: AutopilotReadyJob[] = [];
      let i = 0;
      for (const j of pool) {
        i += 1;
        setStep(`Writing application ${i}/${pool.length}: ${j.title ?? "role"}${j.company ? ` at ${j.company}` : ""}…`);
        const base = buildApplyKit(parsed, j);
        let kit = { resume: base.resumeText, coverLetter: base.coverLetter, pitch: base.pitch };
        let usedAi = false;
        if (settings.useAi && aiEnabled === true) {
          try {
            kit = await aiKit(parsed.text, j);
            usedAi = true;
          } catch {
            errors.push(`AI rewrite failed for ${j.title ?? "a job"}; used the standard kit.`);
          }
        }
        await saveApplyKit(email, {
          jobId: j.id,
          jobTitle: j.title,
          company: j.company,
          url: j.applyUrl ?? j.url,
          fitScore: j.fit.score,
          tailoredResume: kit.resume,
          coverLetter: kit.coverLetter,
          pitch: kit.pitch,
        });
        kitted.add(j.id);
        localStorage.setItem(k(email, "kitted"), JSON.stringify([...kitted].slice(-2000)));
        d.upsertTracker(j.id, { status: "saved", note: `Autopilot: kit ready (fit ${j.fit.score}). Review and submit.` });
        ready.push({
          id: j.id,
          title: j.title,
          company: j.company,
          score: j.fit.score,
          url: j.url,
          applyUrl: j.applyUrl,
          applyType: j.applyType,
          ai: usedAi,
        });
      }

      const result: AutopilotRun = { at: Date.now(), found: uniq.size, fresh: fresh.length, ready, errors };
      setLastRun(result);
      localStorage.setItem(k(email, "last"), JSON.stringify(result));
    } finally {
      runningRef.current = false;
      setRunning(false);
      setStep("");
    }
  }, [email, settings, aiEnabled]);

  const nextRunAt = settings.enabled ? (lastRun?.at ?? 0) + settings.everyHours * 3_600_000 : null;

  // Automatic runs: on load and every 10 minutes while the dashboard is open.
  useEffect(() => {
    // Wait for the AI check so the first automatic run uses it when available.
    if (!settings.enabled || !deps.ready || !deps.profile.onboarded || blocker || aiEnabled === null) return;
    const tick = () => {
      const due = (lastRun?.at ?? 0) + settings.everyHours * 3_600_000;
      if (Date.now() >= due) void run();
    };
    const first = setTimeout(tick, 2500);
    const id = setInterval(tick, 10 * 60_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, [settings.enabled, settings.everyHours, deps.ready, deps.profile.onboarded, blocker, lastRun, run, aiEnabled]);

  return { settings, setSettings, running, step, lastRun, nextRunAt, blocker, run };
}
