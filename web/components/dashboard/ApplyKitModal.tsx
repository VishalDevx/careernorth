"use client";

import { useEffect, useMemo, useState } from "react";
import {
  X,
  Check,
  Download,
  Sparkles,
  FileText,
  Mail,
  MessageSquare,
  AlertTriangle,
  Wand2,
  Loader2,
  RotateCcw,
  ExternalLink,
  ClipboardList,
  Briefcase,
  MapPin,
  Wallet,
  BadgeCheck,
  CircleAlert,
  Copy,
} from "lucide-react";
import type { ParsedResume } from "@core/resume/parser";
import { displaySkill } from "@core/resume/parser";
import type { LoadedJob } from "./types";
import { buildApplyKit, downloadKitMarkdown } from "@/lib/kit";
import { saveApplyKit } from "@/lib/history";
import { buildAnswers, type Answer } from "@/lib/answers";
import { kitAutofillPayload } from "@/lib/autofill";
import { safeHost } from "@/lib/jd";
import { CopyButton, GateNotice } from "./shared";
import { findEchoes } from "@core/tailor/echo";
import { useDashboard } from "./Dashboard";

type KitTab = "job" | "resume" | "letter" | "answers";

export default function ApplyKitModal({
  job,
  parsed,
  email,
  onClose,
  onSave,
  onOpenTailor,
  initialTab = "resume",
}: {
  job: LoadedJob;
  parsed: ParsedResume;
  email: string;
  onClose: () => void;
  onSave?: () => void;
  onOpenTailor?: () => void;
  initialTab?: KitTab;
}) {
  const { profile, setJobStatus, trackerFor, setActiveTabTo } = useDashboard();
  const baseKit = useMemo(() => buildApplyKit(parsed, job), [parsed, job]);
  const [tab, setTab] = useState<KitTab>(initialTab);
  const [resumeText, setResumeText] = useState(baseKit.resumeText);
  const [coverLetter, setCoverLetter] = useState(baseKit.coverLetter);
  const [pitch, setPitch] = useState(baseKit.pitch);
  const [answers, setAnswers] = useState<Answer[]>(() => buildAnswers(profile, email, parsed, job, job.fit));
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiChanges, setAiChanges] = useState<string[]>([]);
  const [opened, setOpened] = useState(false);
  const [pdfBusy, setPdfBusy] = useState<"resume" | "letter" | null>(null);
  const status = trackerFor(job.id)?.status;
  // Sentences the letter copied from the posting; recruiters spot their own words.
  const echoes = useMemo(() => findEchoes(coverLetter, job.description ?? ""), [coverLetter, job.description]);
  const applied = status === "applied" || status === "interview" || status === "offer";

  const weakFit = Boolean(job.fit && job.fit.score < 65);
  const applyUrl = safeHost(job.applyUrl) ? job.applyUrl! : safeHost(job.url) ? job.url! : null;
  const isDirect = job.applyType === "direct";
  const missingAnswers = answers.filter((a) => a.missing && !a.answer.trim());
  const setAnswer = (id: string, v: string) => setAnswers((prev) => prev.map((x) => (x.id === id ? { ...x, answer: v } : x)));

  useEffect(() => {
    fetch("/api/ai/tailor")
      .then((r) => r.json())
      .then((d: { enabled?: boolean }) => setAiEnabled(Boolean(d.enabled)))
      .catch(() => setAiEnabled(false));
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function aiRewrite() {
    setAiBusy(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resume: parsed.text,
          job: { title: job.title, company: job.company, description: job.description },
          missingSkills: job.fit?.missingSkills ?? [],
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        resume?: string;
        coverLetter?: string;
        pitch?: string;
        whyCompany?: string;
        changes?: string[];
        error?: string;
      };
      if (!res.ok || !data.resume) throw new Error(data.error ?? "AI rewrite failed.");
      setResumeText(data.resume);
      if (data.coverLetter) setCoverLetter(data.coverLetter);
      if (data.pitch) setPitch(data.pitch);
      if (data.whyCompany) {
        setAnswers((prev) => prev.map((a) => (a.id === "why-company" ? { ...a, answer: data.whyCompany! } : a)));
      }
      setAiChanges(data.changes ?? []);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "AI rewrite failed.");
    } finally {
      setAiBusy(false);
    }
  }

  function resetToBase() {
    setResumeText(baseKit.resumeText);
    setCoverLetter(baseKit.coverLetter);
    setPitch(baseKit.pitch);
    setAnswers(buildAnswers(profile, email, parsed, job, job.fit));
    setAiChanges([]);
  }

  async function saveToHistory() {
    setSaving(true);
    await saveApplyKit(email, {
      jobId: job.id,
      jobTitle: job.title,
      company: job.company,
      url: applyUrl ?? job.url,
      fitScore: job.fit?.score ?? null,
      tailoredResume: resumeText,
      coverLetter,
      pitch,
    });
    setSaved(true);
    setSaving(false);
    onSave?.();
  }

  async function downloadResume() {
    setPdfBusy("resume");
    try {
      const { downloadPdf, pdfFileName, resumeToPdf } = await import("@/lib/resume-pdf");
      downloadPdf(await resumeToPdf(resumeText, `${parsed.name ?? "Resume"}`), pdfFileName(parsed.name ?? profile.name, job.company, "resume"));
    } finally {
      setPdfBusy(null);
    }
  }

  async function downloadLetter() {
    setPdfBusy("letter");
    try {
      const { downloadPdf, letterToPdf, pdfFileName } = await import("@/lib/resume-pdf");
      const contact = [email, profile.apply.phone || parsed.phone, profile.location || parsed.location].filter(Boolean).join("  |  ");
      downloadPdf(
        await letterToPdf(coverLetter, { name: parsed.name ?? profile.name, contact }),
        pdfFileName(parsed.name ?? profile.name, job.company, "cover-letter"),
      );
    } finally {
      setPdfBusy(null);
    }
  }

  function openApplication() {
    if (!applyUrl) return;
    // Hand this job's cover letter and answers to the CareerNorth Autofill bookmark.
    navigator.clipboard?.writeText(kitAutofillPayload(coverLetter, answers, job.company ?? "")).catch(() => {});
    window.open(applyUrl, "_blank", "noopener,noreferrer");
    setOpened(true);
    // Keep a copy of exactly what was sent.
    if (!saved) void saveToHistory();
    setJobStatus(job.id, status && status !== "saved" ? status : "saved");
  }

  function markApplied() {
    setJobStatus(job.id, "applied");
    if (!saved) void saveToHistory();
  }

  const downloadMd = `data:text/markdown;charset=utf-8,${encodeURIComponent(
    downloadKitMarkdown({ ...baseKit, resumeText, coverLetter, pitch }),
  )}`;

  const tabs: Array<{ id: KitTab; label: string; icon: typeof FileText; badge?: number }> = [
    { id: "job", label: "Job", icon: Briefcase },
    { id: "resume", label: "Resume", icon: FileText },
    { id: "letter", label: "Cover letter", icon: Mail },
    { id: "answers", label: "Form answers", icon: ClipboardList, badge: missingAnswers.length || undefined },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 sm:items-center sm:p-6">
      <button className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Close" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Apply to ${job.title ?? "job"}`}
        className="relative flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl border border-line bg-card shadow-[var(--shadow-pop)] sm:rounded-2xl"
      >
        {/* header */}
        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-line px-6 pb-3 pt-5">
          <div className="min-w-0">
            <p className="eyebrow">Apply</p>
            <h3 className="mt-1 truncate font-display text-lg font-bold tracking-tight">{job.title ?? "Untitled role"}</h3>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate2">
              <span>{job.company ? `@ ${job.company}` : "Direct application"}</span>
              {job.location && (
                <span className="inline-flex items-center gap-1 text-xs">
                  <MapPin className="h-3 w-3" /> {job.location}
                </span>
              )}
              {job.salary && (
                <span className="inline-flex items-center gap-1 text-xs">
                  <Wallet className="h-3 w-3" /> {job.salary}
                </span>
              )}
              {job.fit && (
                <span
                  className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
 weakFit ? "bg-amber-500/10 text-amber-600" : "bg-pulse/10 text-pulse"
 }`}
                >
                  {job.fit.score}/100 fit
                </span>
              )}
              {applied && (
                <span className="inline-flex items-center gap-1 rounded-md bg-pulse/10 px-2 py-0.5 text-xs font-semibold text-pulse">
                  <BadgeCheck className="h-3 w-3" /> {status === "applied" ? "Applied" : status}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-faint transition-colors hover:bg-bg2 hover:text-ink"
            aria-label="Close"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* tabs */}
        <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-line px-4" role="tablist">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`relative flex shrink-0 items-center gap-1.5 px-3 py-2.5 text-xs font-medium transition-colors ${
 tab === t.id ? "text-pulse" : "text-faint hover:text-ink"
 }`}
            >
              <t.icon className="h-3.5 w-3.5" /> {t.label}
              {t.badge ? (
                <span className="rounded-full bg-amber-500/15 px-1.5 text-[10px] font-bold text-amber-600">{t.badge}</span>
              ) : null}
              {tab === t.id && <span className="absolute inset-x-2 -bottom-px h-0.5 rounded-full bg-pulse" />}
            </button>
          ))}
        </div>

        {/* weak-fit banner */}
        {weakFit && tab !== "job" && (
          <div className="flex shrink-0 items-start gap-2.5 border-b border-amber-500/20 bg-amber-500/5 px-6 py-2.5">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <div className="flex-1 text-xs text-slate2">
              Weak fit: tailor before applying.{aiEnabled ? " Try AI rewrite below." : ""}
            </div>
            {onOpenTailor && (
              <button
                onClick={() => {
                  onOpenTailor();
                  onClose();
                }}
                className="shrink-0 rounded-lg bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-600 transition-colors hover:bg-amber-500/20"
              >
                Tailoring tips
              </button>
            )}
          </div>
        )}

        {/* body */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {tab !== "job" && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-pulse/20 bg-pulse/5 px-4 py-2.5 text-sm">
              <Wand2 className="h-4 w-4 shrink-0 text-pulse" />
              <p className="min-w-0 flex-1 text-xs text-slate2">
                {aiEnabled
                  ? "AI rewrite tailors the resume, letter and answers to this job. It rephrases and never invents."
                  : "Everything below is editable. Add an LLM key on the server to unlock AI rewriting."}
              </p>
              {aiEnabled && (
                <button onClick={aiRewrite} disabled={aiBusy} className="btn-primary gap-1.5 text-xs disabled:opacity-60">
                  {aiBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Wand2 className="h-3.5 w-3.5" />}
                  {aiBusy ? "Rewriting…" : aiChanges.length ? "Rewrite again" : "AI rewrite"}
                </button>
              )}
              {aiChanges.length > 0 && (
                <button onClick={resetToBase} className="btn-ghost gap-1.5 text-xs" title="Back to the original draft">
                  <RotateCcw className="h-3.5 w-3.5" /> Reset
                </button>
              )}
            </div>
          )}
          {aiError && <p className="text-xs text-cyber">{aiError}</p>}
          {aiChanges.length > 0 && tab !== "job" && (
            <ul className="space-y-1 rounded-xl bg-bg2 px-4 py-3 text-xs text-slate2">
              {aiChanges.map((c) => (
                <li key={c} className="flex gap-2">
                  <Check className="mt-0.5 h-3 w-3 shrink-0 text-pulse" /> {c}
                </li>
              ))}
            </ul>
          )}

          {tab === "job" && <JobPane job={job} />}

          {tab === "resume" && job.fit && (job.fit.gates.length > 0 || job.integrityWarning) && (
            <div className="mb-4">
              <GateNotice gates={job.fit.gates} integrityWarning={job.integrityWarning} />
            </div>
          )}

          {tab === "resume" && (
            <>
              <KitSection
                icon={<FileText className="h-4 w-4 text-pulse" />}
                label="Tailored resume"
                text={resumeText}
                onChange={setResumeText}
                mono
                rows={16}
                action={
                  <button onClick={downloadResume} disabled={pdfBusy !== null} className="btn-ghost gap-1.5 text-xs">
                    {pdfBusy === "resume" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                    PDF
                  </button>
                }
              />
              <KitSection
                icon={<MessageSquare className="h-4 w-4 text-north" />}
                label="Recruiter message (LinkedIn / email)"
                text={pitch}
                onChange={setPitch}
                rows={4}
              />
            </>
          )}

          {tab === "letter" && (
            <>
            <KitSection
              icon={<Mail className="h-4 w-4 text-pulse" />}
              label="Cover letter"
              text={coverLetter}
              onChange={setCoverLetter}
              rows={16}
              action={
                <button onClick={downloadLetter} disabled={pdfBusy !== null} className="btn-ghost gap-1.5 text-xs">
                  {pdfBusy === "letter" ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                  PDF
                </button>
              }
            />
            <div
              className={`mt-3 rounded-xl border px-4 py-3 text-xs ${
                echoes.length ? "border-amber-500/25 bg-amber-500/5" : "border-line bg-bg2/60"
              }`}
            >
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-slate2">Copied-phrase check</p>
              {echoes.length === 0 ? (
                <p className="mt-1 text-slate2">
                  <Check className="mr-1 inline h-3.5 w-3.5 text-pulse" />
                  No sentences lifted from the posting. Keywords are reused, the wording is yours.
                </p>
              ) : (
                <>
                  <p className="mt-1 text-slate2">
                    {echoes.length} phrase{echoes.length > 1 ? "s are" : " is"} copied word for word from the posting. Recruiters
                    notice their own sentences. Keep the keywords, reword the rest in your own voice:
                  </p>
                  <ul className="mt-2 space-y-1.5">
                    {echoes.slice(0, 8).map((e, i) => (
                      <li key={i} className="border-l-2 border-amber-500/60 pl-2 text-ink">
                        &ldquo;{e.text}&rdquo;
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
            </>
          )}

          {tab === "answers" && (
            <div className="space-y-3">
              {missingAnswers.length > 0 && (
                <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-3 text-xs text-slate2">
                  <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <p className="flex-1">
                    {missingAnswers.length} answer{missingAnswers.length > 1 ? "s need" : " needs"} your input. Fill them here,
                    or save them once in{" "}
                    <button
                      className="font-medium text-pulse underline underline-offset-2"
                      onClick={() => {
                        setActiveTabTo("profile");
                        onClose();
                      }}
                    >
                      Profile → Application details
                    </button>{" "}
                    so every future application is pre-filled.
                  </p>
                </div>
              )}
              <div className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-card">
                {answers
                  .filter((a) => !a.long)
                  .map((a) => (
                    <AnswerRow key={a.id} a={a} onChange={(v) => setAnswer(a.id, v)} />
                  ))}
              </div>
              {answers
                .filter((a) => a.long)
                .map((a) => (
                  <AnswerRow key={a.id} a={a} onChange={(v) => setAnswer(a.id, v)} />
                ))}
            </div>
          )}
        </div>

        {/* footer: the apply flow */}
        <div className="shrink-0 border-t border-line bg-bg2/50 px-6 py-4">
          {opened && !applied ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-slate2">
                Submitted the form on <span className="font-medium text-ink">{safeHost(applyUrl) ?? "the job page"}</span>?
              </p>
              <div className="flex gap-2">
                <button onClick={() => setOpened(false)} className="btn-ghost text-xs">
                  Not yet
                </button>
                <button onClick={markApplied} className="btn-primary text-xs">
                  <BadgeCheck className="h-4 w-4" /> Yes, mark as applied
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button onClick={downloadResume} disabled={pdfBusy !== null} className="btn-ghost gap-1.5 text-xs">
                  <Download className="h-3.5 w-3.5" /> Resume PDF
                </button>
                <button onClick={downloadLetter} disabled={pdfBusy !== null} className="btn-ghost gap-1.5 text-xs">
                  <Download className="h-3.5 w-3.5" /> Letter PDF
                </button>
                <a href={downloadMd} download="careernorth-apply-kit.md" className="btn-ghost gap-1.5 text-xs" title="Everything as one Markdown file">
                  .md
                </a>
                <button onClick={saveToHistory} disabled={saving || saved} className="btn-ghost gap-1.5 text-xs disabled:opacity-60">
                  {saved ? <Check className="h-3.5 w-3.5 text-pulse" /> : saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                  {saved ? "Saved to history" : "Save kit to history"}
                </button>
              </div>
              {applied ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-medium text-pulse">
                  <BadgeCheck className="h-4 w-4" /> Applied, tracked in Tracker
                </span>
              ) : applyUrl ? (
                <button onClick={openApplication} className="btn-primary" title={isDirect ? "Employer's own form: no job-board account needed" : undefined}>
                  <ExternalLink className="h-4 w-4" />
                  {isDirect ? "Apply on company site" : "Open application"}
                </button>
              ) : (
                <button onClick={markApplied} className="btn-primary">
                  <BadgeCheck className="h-4 w-4" /> Mark as applied
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function JobPane({ job }: { job: LoadedJob }) {
  const fit = job.fit;
  const highlighted = useMemo(() => highlightSkills(job.description, fit?.matchedSkills ?? [], fit?.missingSkills ?? []), [job.description, fit]);
  return (
    <div className="space-y-4">
      {fit && (
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-pulse/20 bg-pulse/5 p-3">
            <p className="text-[11px] font-semibold text-pulse">You have</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {fit.matchedSkills.length ? (
                fit.matchedSkills.map((s) => (
                  <span key={s} className="rounded-md bg-pulse/10 px-2 py-0.5 text-xs text-pulse">
                    {displaySkill(s)}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate2">No listed skills matched yet.</span>
              )}
            </div>
          </div>
          <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
            <p className="text-[11px] font-semibold text-amber-600">Gaps</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {fit.missingSkills.length ? (
                fit.missingSkills.map((s) => (
                  <span key={s} className="rounded-md bg-amber-500/10 px-2 py-0.5 text-xs text-amber-700">
                    {displaySkill(s)}
                  </span>
                ))
              ) : (
                <span className="text-xs text-slate2">None. You cover every skill we recognized.</span>
              )}
            </div>
          </div>
        </div>
      )}
      {fit && fit.reasoning.length > 0 && (
        <ul className="space-y-1 text-xs text-slate2">
          {fit.reasoning.map((r) => (
            <li key={r} className="flex gap-2">
              <span className="text-pulse">›</span> {r}
            </li>
          ))}
        </ul>
      )}
      <div className="rounded-xl border border-line bg-card p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-ink">Full job description</p>
          {safeHost(job.url) && (
            <a href={job.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-north hover:underline">
              {safeHost(job.url)} <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
        <div className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate2">{highlighted}</div>
      </div>
    </div>
  );
}

function highlightSkills(text: string, matched: string[], missing: string[]): React.ReactNode[] {
  const terms = new Map<string, "have" | "gap">();
  for (const s of matched) {
    terms.set(s.toLowerCase(), "have");
    terms.set(displaySkill(s).toLowerCase(), "have");
  }
  for (const s of missing) {
    terms.set(s.toLowerCase(), "gap");
    terms.set(displaySkill(s).toLowerCase(), "gap");
  }
  const keys = [...terms.keys()].filter((k) => k.length > 1).sort((a, b) => b.length - a.length);
  if (keys.length === 0) return [text];
  const re = new RegExp(`(?<![\\w+#.])(${keys.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})(?![\\w+#])`, "gi");
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    const kind = terms.get(m[0].toLowerCase());
    if (!kind) continue;
    parts.push(text.slice(last, m.index));
    parts.push(
      <mark
        key={`${m.index}`}
        className={`rounded px-0.5 ${kind === "have" ? "bg-pulse/15 text-[#15803d]" : "bg-amber-500/15 text-amber-700"}`}
      >
        {m[0]}
      </mark>,
    );
    last = (m.index ?? 0) + m[0].length;
  }
  parts.push(text.slice(last));
  return parts;
}

function AnswerRow({ a, onChange }: { a: Answer; onChange: (v: string) => void }) {
  const empty = Boolean(a.missing && !a.answer.trim());
  if (a.long) {
    return (
      <div className="rounded-xl border border-line bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[13px] font-medium text-ink">{a.question}</p>
          {a.answer.trim() && <CopyButton text={a.answer} label="Copy" />}
        </div>
        <textarea
          value={a.answer}
          onChange={(e) => onChange(e.target.value)}
          rows={4}
          aria-label={a.question}
          className="mt-2.5 w-full resize-y rounded-lg border border-line bg-bg/50 p-3 text-sm leading-relaxed text-ink outline-none focus:border-pulse focus:bg-card focus:ring-2 focus:ring-pulse/15"
        />
      </div>
    );
  }
  return (
    <div className={`grid items-center gap-x-4 gap-y-1 px-4 py-2.5 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)_auto] ${empty ? "bg-sun/10" : ""}`}>
      <label className="text-[13px] text-slate2">{a.question}</label>
      <input
        value={a.answer}
        onChange={(e) => onChange(e.target.value)}
        placeholder={empty ? "Needs your answer" : ""}
        aria-label={a.question}
        className="w-full rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm text-ink outline-none placeholder:text-[#9a6a0c] hover:border-line focus:border-pulse focus:bg-card focus:ring-2 focus:ring-pulse/15"
      />
      <InlineCopy text={a.answer} />
    </div>
  );
}

function InlineCopy({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  if (!text.trim()) return <span className="hidden w-7 sm:block" />;
  return (
    <button
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setDone(true);
        setTimeout(() => setDone(false), 1400);
      }}
      className="flex h-7 w-7 items-center justify-center justify-self-end rounded-md text-faint transition-colors hover:bg-bg2 hover:text-ink"
      title="Copy"
      aria-label="Copy answer"
    >
      {done ? <Check className="h-3.5 w-3.5 text-pulse" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

function KitSection({
  icon,
  label,
  text,
  onChange,
  mono = false,
  rows = 8,
  action,
}: {
  icon: React.ReactNode;
  label: string;
  text: string;
  onChange: (v: string) => void;
  mono?: boolean;
  rows?: number;
  action?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs font-semibold text-ink">
          {icon} {label}
        </p>
        <div className="flex items-center gap-2">
          {action}
          <CopyButton text={text} label="Copy" />
        </div>
      </div>
      <textarea
        value={text}
        onChange={(e) => onChange(e.target.value)}
        rows={rows}
        spellCheck
        aria-label={label}
        className={`mt-3 w-full resize-y rounded-lg border border-transparent bg-bg2 p-3 text-sm leading-relaxed text-slate2 outline-none focus:border-pulse/40 ${
 mono ? "font-mono text-xs" : ""
 }`}
      />
    </div>
  );
}
