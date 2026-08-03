"use client";

import { useMemo, useState } from "react";
import { X, Check, Download, Sparkles, FileText, Mail, MessageSquare, AlertTriangle } from "lucide-react";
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
  const kit = useMemo(() => buildApplyKit(parsed, job), [parsed, job]);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  const weakFit = Boolean(job.fit && job.fit.score < 65);

  async function handleSave() {
    setSaving(true);
    await saveApplyKit(email, {
      jobId: job.id,
      jobTitle: job.title,
      company: job.company,
      url: job.url,
      fitScore: job.fit?.score ?? null,
      tailoredResume: kit.resumeText,
      coverLetter: kit.coverLetter,
      pitch: kit.pitch,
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
          <KitSection
            icon={<FileText className="h-4 w-4 text-pulse" />}
            label="Tailored resume"
            text={kit.resumeText}
            mono
          />
          <KitSection
            icon={<MessageSquare className="h-4 w-4 text-north" />}
            label="Recruiter pitch"
            text={kit.pitch}
          />
          <KitSection icon={<Mail className="h-4 w-4 text-pulse" />} label="Cover letter" text={kit.coverLetter} />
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
  mono = false,
}: {
  icon: React.ReactNode;
  label: string;
  text: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-xl border border-line bg-card p-4">
      <div className="flex items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-xs font-semibold text-ink">
          {icon} {label}
        </p>
        <CopyButton text={text} label="Copy" />
      </div>
      <div
        className={`mt-3 max-h-48 overflow-y-auto whitespace-pre-wrap rounded-lg bg-bg2 p-3 text-sm leading-relaxed text-slate2 ${
          mono ? "font-mono text-xs" : ""
        }`}
      >
        {text}
      </div>
    </div>
  );
}
