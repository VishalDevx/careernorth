"use client";

import { useEffect, useMemo, useState } from "react";
import { X, Check, Download, Sparkles, FileText, Mail, MessageSquare, AlertTriangle, Wand2, Loader2, RotateCcw } from "lucide-react";
import type { ParsedResume } from "@core/resume/parser";
import type { LoadedJob } from "./types";
import { buildApplyKit, downloadKitMarkdown } from "@/lib/kit";
import { saveApplyKit } from "@/lib/history";
import { CopyButton } from "./shared";

export default function ApplyKitModal({
  job,
  parsed,
  email,
  onClose,
  onSave,
  onOpenTailor,
}: {
  job: LoadedJob;
  parsed: ParsedResume;
  email: string;
  onClose: () => void;
  onSave?: () => void;
  onOpenTailor?: () => void;
}) {
  const baseKit = useMemo(() => buildApplyKit(parsed, job), [parsed, job]);
  const [resumeText, setResumeText] = useState(baseKit.resumeText);
  const [coverLetter, setCoverLetter] = useState(baseKit.coverLetter);
  const [pitch, setPitch] = useState(baseKit.pitch);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiChanges, setAiChanges] = useState<string[]>([]);
  const kit = { ...baseKit, resumeText, coverLetter, pitch };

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
        changes?: string[];
        error?: string;
      };
      if (!res.ok || !data.resume) throw new Error(data.error ?? "AI rewrite failed.");
      setResumeText(data.resume);
      if (data.coverLetter) setCoverLetter(data.coverLetter);
      if (data.pitch) setPitch(data.pitch);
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
    setAiChanges([]);
  }

  const weakFit = Boolean(job.fit && job.fit.score < 65);

  async function handleSave() {
    setSaving(true);
    await saveApplyKit(email, {
      jobId: job.id,
      jobTitle: job.title,
      company: job.company,
      url: job.url,
      fitScore: job.fit?.score ?? null,
      tailoredResume: resumeText,
      coverLetter,
      pitch,
    });
    setSaved(true);
    setSaving(false);
    onSave?.();
    setTimeout(() => setSaved(false), 2200);
  }

  const downloadHref = `data:text/markdown;charset=utf-8,${encodeURIComponent(downloadKitMarkdown(kit))}`;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/50 p-0 backdrop-blur-sm sm:items-center sm:p-6">
      <button className="absolute inset-0 cursor-default" onClick={onClose} aria-label="Close" />
      <div className="relative flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-line bg-card shadow-[0_30px_80px_rgba(16,24,40,0.3)] sm:rounded-2xl">
        {/* header */}
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div>
            <p className="eyebrow">// apply kit</p>
            <h3 className="mt-1 font-display text-lg font-bold tracking-tight">{job.title ?? "Untitled role"}</h3>
            <p className="mt-0.5 text-sm text-slate2">
              {job.company ? `@ ${job.company}` : "Direct application"}
              {job.fit && (
                <span
                  className={`ml-2 rounded-md px-2 py-0.5 text-xs font-semibold ${
                    weakFit ? "bg-amber-500/10 text-amber-600" : "bg-[#16a34a]/10 text-[#16a34a]"
                  }`}
                >
                  {job.fit.score}/100 fit
                </span>
              )}
            </p>
          </div>
          <button
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-faint transition-colors hover:bg-bg2 hover:text-ink"
            aria-label="Close"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        {/* weak-fit banner */}
        {weakFit && (
          <div className="flex items-start gap-2.5 border-b border-amber-500/20 bg-amber-500/5 px-6 py-3">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
            <div className="flex-1 text-sm text-slate2">
              This role is a <span className="font-medium text-ink">weak fit</span> for your resume. We recommend
              tailoring your resume to this job first so your application actually gets shortlisted.
            </div>
            {onOpenTailor && (
              <button
                onClick={() => {
                  onOpenTailor();
                  onClose();
                }}
                className="shrink-0 rounded-lg bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600 transition-colors hover:bg-amber-500/20"
              >
                Redesign resume
              </button>
            )}
          </div>
        )}

        {/* kit body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-pulse/20 bg-pulse/5 px-4 py-3 text-sm">
            <Wand2 className="h-4 w-4 shrink-0 text-pulse" />
            <p className="min-w-0 flex-1 text-slate2">
              {aiEnabled
                ? "Rewrite the resume, letter and pitch for this exact job with AI — it rephrases, never invents."
                : "Edit any section below before copying. Add an LLM API key on the server to unlock AI rewriting."}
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
          {aiError && <p className="text-xs text-cyber">{aiError}</p>}
          {aiChanges.length > 0 && (
            <ul className="space-y-1 rounded-xl bg-bg2 px-4 py-3 text-xs text-slate2">
              {aiChanges.map((c) => (
                <li key={c} className="flex gap-2">
                  <Check className="mt-0.5 h-3 w-3 shrink-0 text-[#16a34a]" /> {c}
                </li>
              ))}
            </ul>
          )}
          <KitSection
            icon={<FileText className="h-4 w-4 text-pulse" />}
            label="Tailored resume"
            text={resumeText}
            onChange={setResumeText}
            mono
            rows={14}
          />
          <KitSection
            icon={<MessageSquare className="h-4 w-4 text-north" />}
            label="Recruiter pitch"
            text={pitch}
            onChange={setPitch}
            rows={4}
          />
          <KitSection
            icon={<Mail className="h-4 w-4 text-pulse" />}
            label="Cover letter"
            text={coverLetter}
            onChange={setCoverLetter}
            rows={10}
          />
        </div>

        {/* footer */}
        <div className="border-t border-line bg-bg2/50 px-6 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="flex items-center gap-1.5 text-xs text-faint">
              <Sparkles className="h-3.5 w-3.5 text-pulse" /> Copy-paste mode — review, then submit on the job page.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <a href={downloadHref} download="careernorth-apply-kit.md" className="btn-ghost gap-1.5 text-xs">
                <Download className="h-3.5 w-3.5" /> Download kit
              </a>
              <button onClick={handleSave} disabled={saving} className="btn-primary disabled:opacity-50">
                {saved ? <Check className="h-4 w-4 text-white" /> : saving ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <Sparkles className="h-4 w-4" />}
                {saved ? "Saved to history" : saving ? "Saving…" : "Save kit to history"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function KitSection({
  icon,
  label,
  text,
  onChange,
  mono = false,
  rows = 8,
}: {
  icon: React.ReactNode;
  label: string;
  text: string;
  onChange: (v: string) => void;
  mono?: boolean;
  rows?: number;
}) {
  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs font-semibold text-ink">
          {icon} {label}
        </p>
        <CopyButton text={text} label="Copy" />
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
