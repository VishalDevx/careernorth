"use client";

import { useMemo, useState } from "react";
import {
  Search,
  Loader2,
  PenLine,
  ExternalLink,
  Trash2,
  Rocket,
  Check,
  GraduationCap,
  FileText,
  Download,
  ClipboardList,
  Sparkles,
  AlertTriangle,
  MapPin,
  Wallet,
} from "lucide-react";
import { tailorResume } from "@core/tailor/tailor";
import type { TailoredResume } from "@core/tailor/tailor";
import type { ParsedResume } from "@core/resume/parser";
import { useDashboard } from "./Dashboard";
import { Heading, EmptyState, CopyButton, Card, VerdictBadge, GateNotice } from "./shared";
import ApplyKitModal from "./ApplyKitModal";
import { tailoredResumeText } from "@/lib/kit";
import { guessJobMeta, safeHost } from "@/lib/jd";
import type { LoadedJob, Tab } from "./types";
import { byFit } from "./rank";
import type { TrackerStatus } from "@/lib/user-store";

const SOURCES = [
  { id: "companies", label: "Company sites" },
  { id: "remotive", label: "Remotive" },
  { id: "remoteok", label: "RemoteOK" },
  { id: "himalayas", label: "Himalayas" },
  { id: "jobicy", label: "Jobicy" },
  { id: "arbeitnow", label: "Arbeitnow" },
  { id: "linkedin", label: "LinkedIn (beta)" },
] as const;
type SourceId = (typeof SOURCES)[number]["id"];
const DEFAULT_SOURCES: SourceId[] = ["companies", "remotive", "remoteok", "himalayas", "jobicy", "arbeitnow"];

interface SearchResponse {
  jobs?: Array<{
    id: string;
    title: string;
    company?: string;
    location?: string;
    url: string;
    description: string;
    source: string;
    postedAt?: string;
    salary?: string;
    applyUrl?: string;
    applyType?: "direct" | "board";
  }>;
  sources?: Array<{ source: string; ok: boolean; count: number; error?: string }>;
  links?: Array<{ id: string; label: string; url: string }>;
  error?: string;
}

const STATUS_LABELS: Record<TrackerStatus, string> = {
  saved: "Saved",
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
};

export default function JobsTab({ onNavigate }: { onNavigate: (t: Tab) => void }) {
  const {
    email,
    parsed,
    activeResume,
    jobs,
    addJobs,
    removeJob,
    selectedJobId,
    setSelectedJobId,
    tracker,
    trackerFor,
    setJobStatus,
    addResume,
  } = useDashboard();

  const { profile } = useDashboard();
  const [jdText, setJdText] = useState("");
  const [jdTitle, setJdTitle] = useState("");
  const [jdCompany, setJdCompany] = useState("");
  const [jdUrl, setJdUrl] = useState("");
  const [query, setQuery] = useState(() => profile.targetRole || "");
  const [location, setLocation] = useState("");
  const [sources, setSources] = useState<SourceId[]>(DEFAULT_SOURCES);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchInfo, setSearchInfo] = useState<string | null>(null);
  const [boardLinks, setBoardLinks] = useState<SearchResponse["links"]>([]);
  const [savedForJob, setSavedForJob] = useState<string | null>(null);
  const [kitJob, setKitJob] = useState<LoadedJob | null>(null);
  const [kitTab, setKitTab] = useState<"job" | "resume">("resume");
  const openKit = (j: LoadedJob, t: "job" | "resume" = "resume") => {
    setKitTab(t);
    setKitJob(j);
  };

  const selectedJob = jobs.find((j) => j.id === selectedJobId) ?? null;
  const guessed = useMemo(() => guessJobMeta(jdText), [jdText]);

  function addPasted() {
    if (jdText.trim().length < 40) return;
    const job: LoadedJob = {
      id: `paste-${Date.now()}`,
      title: jdTitle.trim() || guessed.title,
      company: jdCompany.trim() || guessed.company,
      url: safeHost(jdUrl.trim()) ? jdUrl.trim() : undefined,
      description: jdText.trim(),
      source: "pasted",
      addedAt: Date.now(),
    };
    addJobs([job]);
    setJdText("");
    setJdTitle("");
    setJdCompany("");
    setJdUrl("");
    setSelectedJobId(null);
  }

  function toggleSource(id: SourceId) {
    setSources((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  }

  async function search() {
    const q = query.trim();
    if (q.length < 2 || sources.length === 0) return;
    setSearching(true);
    setSearchError(null);
    setSearchInfo(null);
    try {
      const params = new URLSearchParams({ q, sources: sources.join(",") });
      if (location.trim()) params.set("location", location.trim());
      const res = await fetch(`/api/search?${params}`);
      const data = (await res.json().catch(() => ({}))) as SearchResponse;
      setBoardLinks(data.links ?? []);
      if (!res.ok || data.error) {
        setSearchError(data.error ?? `Search failed (HTTP ${res.status}).`);
      }
      const found = data.jobs ?? [];
      const before = new Set(jobs.map((j) => j.id));
      const fresh = found.filter((j) => !before.has(j.id));
      addJobs(found.map((j) => ({ ...j, addedAt: Date.now() })));
      const failed = (data.sources ?? []).filter((s) => !s.ok).map((s) => s.source);
      if (found.length === 0 && !data.error) {
        setSearchInfo(
          `No matching roles on the selected boards. Try a broader title (e.g. "frontend developer"), remove the location, or use the board links below.`,
        );
      } else if (found.length > 0) {
        setSearchInfo(
          `Found ${found.length} role${found.length === 1 ? "" : "s"} (${fresh.length} new), ranked by fit below.` +
            (failed.length ? ` ${failed.join(", ")} didn't respond.` : ""),
        );
      }
    } catch {
      setSearchError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setSearching(false);
    }
  }

  const sorted = useMemo(
    () => [...jobs].sort(byFit),
    [jobs],
  );

  function markJob(jobId: string, status: TrackerStatus) {
    setJobStatus(jobId, status);
    setSavedForJob(jobId);
    setTimeout(() => setSavedForJob(null), 1400);
  }

  const inputCls =
    "w-full rounded-lg border border-line2 bg-card px-3 py-2.5 text-sm outline-none placeholder:text-faint focus:border-pulse focus:ring-2 focus:ring-pulse/15";

  return (
    <div>
      <Heading
        eyebrow="Jobs"
        title="Find your best-fit jobs"
        sub="Search job boards and company career pages, or paste a description. Every role is scored against your active resume."
      />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <p className="eyebrow">Paste a description</p>
          <textarea
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="Paste a job description from LinkedIn, Naukri or a careers page"
            className={`${inputCls} mt-3 h-28 resize-y`}
          />
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <input
              value={jdTitle}
              onChange={(e) => setJdTitle(e.target.value)}
              placeholder={guessed.title ? `Title: ${guessed.title}` : "Job title (optional)"}
              className={inputCls}
            />
            <input
              value={jdCompany}
              onChange={(e) => setJdCompany(e.target.value)}
              placeholder={guessed.company ? `Company: ${guessed.company}` : "Company (optional)"}
              className={inputCls}
            />
          </div>
          <input
            value={jdUrl}
            onChange={(e) => setJdUrl(e.target.value)}
            placeholder="Job link (optional)"
            className={`${inputCls} mt-2`}
          />
          <button
            onClick={addPasted}
            disabled={jdText.trim().length < 40}
            className="btn-primary mt-3 disabled:opacity-40"
          >
            Add &amp; score this job
          </button>
        </Card>

        <Card>
          <p className="eyebrow">Search job boards</p>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
            placeholder="e.g. react developer"
            className={`${inputCls} mt-3`}
          />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
            placeholder="Location (optional), e.g. India or Remote"
            className={`${inputCls} mt-2`}
          />
          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {SOURCES.map((p) => (
              <button
                key={p.id}
                onClick={() => toggleSource(p.id)}
                aria-pressed={sources.includes(p.id)}
                className={`rounded-md px-2.5 py-1 text-[12px] transition-colors ${
 sources.includes(p.id) ? "bg-pulse/10 text-pulse" : "bg-bg2 text-faint hover:text-slate2"
 }`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <button
            onClick={search}
            disabled={searching || query.trim().length < 2 || sources.length === 0}
            className="btn-primary mt-3 disabled:opacity-40"
          >
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {searching ? "Searching…" : "Search & score"}
          </button>
          {searchError && <p className="mt-3 text-xs text-cyber">{searchError}</p>}
          {searchInfo && <p className="mt-3 text-xs text-slate2">{searchInfo}</p>}
          {boardLinks && boardLinks.length > 0 && (
            <div className="mt-3 border-t border-line pt-3">
              <p className="text-[11px] text-faint">
                Also search these boards, then paste a description you like:
              </p>
              <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
                {boardLinks.map((l) => (
                  <a
                    key={l.id}
                    href={l.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-north hover:underline"
                  >
                    {l.label} <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </Card>
      </div>

      {!parsed && (
        <p className="mt-4 rounded-xl border border-north/25 bg-north/5 px-4 py-3 text-sm text-slate2">
          Add a resume first. Jobs are scored against it.
        </p>
      )}

      {/* Shortlist */}
      <div className="mt-8">
        <p className="eyebrow">Shortlist · ranked by fit</p>
        {sorted.length === 0 ? (
          <div className="mt-4">
            <EmptyState
              title="No jobs yet"
              body="Paste a description or run a search to build your shortlist."
            />
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            {sorted.map((j) => {
              const tracked = trackerFor(j.id);
              const fit = j.fit;
              const strongFit = Boolean(fit && !fit.blocked && fit.score >= 65);
              const weakFit = Boolean(fit && !fit.blocked && fit.score < 65);
              return (
                <div
                  key={j.id}
                  className={`rounded-xl border bg-card p-4 transition-colors hover:border-pulse/25 ${
 strongFit ? "border-pulse/25" : "border-line"
 }`}
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        <button
                          onClick={() => parsed && openKit(j, "job")}
                          className="text-left hover:text-pulse hover:underline disabled:hover:no-underline"
                          disabled={!parsed}
                          title={parsed ? "View full job" : "Add a resume to view and apply"}
                        >
                          {j.title ?? "Untitled role"}
                        </button>
                        {j.applyType === "direct" && (
                          <span className="ml-2 rounded bg-pulse/10 px-1.5 py-0.5 align-middle text-[10px] font-semibold text-pulse" title="Apply on the employer's own site: no job-board account needed">
                            direct apply
                          </span>
                        )}
                        {j.company && (
                          <span className="ml-2 text-sm font-normal text-slate2">@ {j.company}</span>
                        )}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate2">
                        {j.description.slice(0, 180)}
                      </p>
                      {(j.location || j.salary) && (
                        <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate2">
                          {j.location && (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" /> {j.location}
                            </span>
                          )}
                          {j.salary && (
                            <span className="inline-flex items-center gap-1">
                              <Wallet className="h-3 w-3" /> {j.salary}
                            </span>
                          )}
                        </p>
                      )}
                      <p className="mt-1 flex items-center gap-2 text-[11.5px] text-faint">
                        <span>{j.source}</span>
                        {safeHost(j.url) ? (
                          <a
                            href={j.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 normal-case text-north hover:underline"
                          >
                            {safeHost(j.url)}
                            <ExternalLink className="h-2.5 w-2.5" />
                          </a>
                        ) : null}
                        {tracked ? ` · tracked as ${STATUS_LABELS[tracked.status]}` : ""}
                      </p>
                    </div>

                    {fit && (
                      <div className="flex items-center gap-3">
                        <div className="text-right">
                          <div className="font-serif text-[30px] leading-none">
                            <span className={strongFit ? "text-pulse" : "text-amber-600"}>
                              {fit.score}
                            </span>
                          </div>
                          <div className="text-[10px] text-faint">
                            {strongFit ? "ready to apply" : "needs redesign"}
                          </div>
                        </div>
                        <VerdictBadge verdict={fit.verdict} />
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2">
                      {fit ? (
                        strongFit ? (
                          <>
                            <button
                              onClick={() => openKit(j)}
                              className="btn-primary gap-1.5 text-xs"
                            >
                              <Rocket className="h-3.5 w-3.5" /> Apply now
                            </button>
                            <button
                              onClick={() => setSelectedJobId(j.id)}
                              className="btn-ghost gap-1.5 text-xs"
                            >
                              <PenLine className="h-3.5 w-3.5" /> Refine details
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              onClick={() => setSelectedJobId(j.id)}
                              className="btn-primary gap-1.5 text-xs"
                            >
                              <PenLine className="h-3.5 w-3.5" /> Redesign resume first
                            </button>
                            <button
                              onClick={() => openKit(j)}
                              className="btn-ghost gap-1.5 text-xs"
                            >
                              <Sparkles className="h-3.5 w-3.5" /> Apply kit
                            </button>
                          </>
                        )
                      ) : null}
                      <select
                        value={tracked?.status ?? "saved"}
                        onChange={(e) => markJob(j.id, e.target.value as TrackerStatus)}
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

                  {weakFit && fit && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-amber-500/5 px-3 py-2 text-xs text-slate2">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" />
                      <p>
                        {fit.score >= 45
                          ? "Good overlap, with a few gaps. Tailor your resume to this posting before you apply."
                          : "Weak fit: key skills are missing. Tailor your resume for this posting, or spend the time on stronger matches."}
                      </p>
                    </div>
                  )}
                  {fit && <GateNotice gates={fit.gates} integrityWarning={j.integrityWarning} />}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Tailor panel */}
      {selectedJob && (
        <TailorPanel
          job={selectedJob}
          parsed={parsed}
          activeResumeName={activeResume?.name}
          onOpenKit={() => openKit(selectedJob)}
          onSaveResume={(name, text) => {
            addResume(name, text);
            setSavedForJob(selectedJob.id);
            setTimeout(() => setSavedForJob(null), 1400);
          }}
          onPrep={() => onNavigate("prep")}
        />
      )}

      {/* Apply kit modal */}
      {kitJob && parsed && (
        <ApplyKitModal
          job={kitJob}
          parsed={parsed}
          email={email}
          onClose={() => setKitJob(null)}
          onOpenTailor={() => setSelectedJobId(kitJob.id)}
          initialTab={kitTab}
        />
      )}
    </div>
  );
}

function TailorPanel({
  job,
  parsed,
  activeResumeName,
  onOpenKit,
  onSaveResume,
  onPrep,
}: {
  job: LoadedJob;
  parsed: ParsedResume | null;
  activeResumeName?: string;
  onOpenKit: () => void;
  onSaveResume: (name: string, text: string) => void;
  onPrep: () => void;
}) {
  const tailored: TailoredResume | null = useMemo(
    () =>
      parsed
        ? tailorResume(parsed, {
            title: job.title,
            company: job.company,
            description: job.description,
          })
        : null,
    [parsed, job],
  );

  if (!tailored) return null;
  const t: TailoredResume = tailored;

  const blocks: Array<[string, string, string]> = [
    ["summary", "Summary draft", t.summaryDraft],
    ["pitch", "Recruiter pitch", t.pitch],
    ["cover", "Cover letter", t.coverLetter],
  ];

  const strongFit = Boolean(job.fit && !job.fit.blocked && job.fit.score >= 65);
  const resumeText = parsed ? tailoredResumeText(parsed, t) : "";

  const downloadHref = () => {
    const content = [
      "# CareerNorth: tailored application",
      "",
      "## Summary draft",
      t.summaryDraft,
      "",
      "## Highlight skills",
      t.highlightSkills.join(", "),
      "",
      "## Bullet guidance",
      ...t.bulletGuidance.map((b) => `- ${b}`),
      "",
      "## Structure notes",
      ...t.structureNotes.map((s) => `- ${s}`),
      "",
      "## Recruiter pitch",
      t.pitch,
      "",
      "## Cover letter",
      "",
      t.coverLetter.replace(new RegExp(parsed?.name ?? "__none__", "g"), parsed?.name ?? "Your Name"),
    ].join("\n");
    return `data:text/markdown;charset=utf-8,${encodeURIComponent(content)}`;
  };

  return (
    <div className="mt-8">
      <div className="flex items-center justify-between">
        <p className="eyebrow">Redesign resume for this role</p>
        <button onClick={onPrep} className="inline-flex items-center gap-1.5 text-sm font-medium text-pulse hover:underline">
          <GraduationCap className="h-4 w-4" /> Prepare for the interview
        </button>
      </div>

      {/* step indicator */}
      <div className="mt-3 flex items-center gap-2 rounded-xl border border-line bg-card px-4 py-3 text-xs text-slate2">
        {[
          ["1", "Redesign resume", true],
          ["2", "Generate apply kit", false],
          ["3", "Apply (copy-paste)", false],
        ].map(([n, label, active], i) => (
          <div key={n as string} className="flex items-center gap-2">
            {i > 0 && <span className="h-px w-6 bg-line" />}
            <span className="flex items-center gap-1.5">
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full font-mono text-[10px] font-bold ${
 active ? "bg-pulse text-white" : "bg-bg2 text-faint"
 }`}
              >
                {n}
              </span>
              <span className={active ? "font-medium text-ink" : "text-faint"}>{label}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="mt-4 rounded-2xl border border-line bg-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-display font-semibold">{job.title ?? "Untitled role"}</p>
          {job.company && <span className="text-sm text-slate2">@ {job.company}</span>}
          {job.fit && (
            <span
              className={`rounded-md px-2 py-0.5 text-xs font-medium ${
 strongFit ? "bg-pulse/10 text-pulse" : "bg-pulse/10 text-pulse"
 }`}
            >
              fit {job.fit.score}/100
            </span>
          )}
          <div className="ml-auto flex flex-wrap gap-2">
            <a href={downloadHref()} download="careernorth-tailored-resume.md" className="btn-ghost gap-1.5 text-xs">
              <Download className="h-3.5 w-3.5" /> Download draft
            </a>
            <button onClick={onOpenKit} className="btn-primary gap-1.5 text-xs">
              <Sparkles className="h-3.5 w-3.5" /> Generate apply kit →
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 space-y-4">
        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="eyebrow">Highlight skills</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {tailored.highlightSkills.map((s) => (
              <span key={s} className="rounded-md bg-pulse/10 px-2.5 py-1 text-xs text-pulse">
                {s}
              </span>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-card p-5">
          <p className="eyebrow">Structure & bullets</p>
          <ul className="mt-3 space-y-2 text-sm text-slate2">
            {tailored.structureNotes.map((s) => (
              <li key={s} className="flex gap-2">
                <span className="text-pulse">›</span> {s}
              </li>
            ))}
            {tailored.bulletGuidance.map((s) => (
              <li key={s} className="flex gap-2">
                <span className="text-pulse">›</span> {s}
              </li>
            ))}
          </ul>
        </div>

        {blocks.map(([key, label, text]) => (
          <div key={key} className="rounded-2xl border border-line bg-card p-5">
            <div className="flex items-center justify-between">
              <p className="eyebrow">{label}</p>
              <CopyButton text={text} />
            </div>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink">{text}</p>
          </div>
        ))}

        {/* Build a tailored resume */}
        <div className="rounded-2xl border border-line bg-card p-5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-pulse" />
            <p className="eyebrow">Resume for this role</p>
          </div>
          <p className="mt-2 text-sm text-slate2">
            Generate a ready-to-apply resume for {job.title ?? "this role"}: your summary rewritten, skills
            re-ordered to mirror the posting{activeResumeName ? `, based on "${activeResumeName}"` : ""}.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              onClick={() =>
                onSaveResume(`${(job.company ?? "role").toLowerCase().replace(/\s+/g, "-")}-resume.txt`, resumeText)
              }
              className="btn-primary"
            >
              <Check className="h-4 w-4" /> Build & save tailored resume
            </button>
            <CopyButton text={resumeText} label="Copy resume text" />
            <button onClick={onOpenKit} className="btn-ghost gap-1.5 text-xs">
              <Sparkles className="h-3.5 w-3.5" /> Open apply kit
            </button>
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-lg bg-bg2 p-3 text-xs text-slate2">
            <ClipboardList className="mt-0.5 h-4 w-4 shrink-0 text-pulse" />
            <p>
              CareerNorth prepares every application but never submits forms for you. You review, then apply.
              Each kit is saved to your History so you can come back to it anytime.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
