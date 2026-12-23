"use client";

import { useRef, useState } from "react";
import { Github, Linkedin, FileText, Loader2, Sparkles, Check, X, AlertTriangle } from "lucide-react";
import { readResumeFile, ACCEPTED_RESUME_TYPES } from "@/lib/resume-file";
import { useDashboard } from "./Dashboard";
import type { UserProfile } from "@/lib/user-store";

interface BuildResult {
  resume: string;
  profile: Partial<{
    name: string;
    headline: string;
    targetRole: string;
    experience: UserProfile["experience"];
    location: string;
    bio: string;
    phone: string;
    linkedin: string;
    github: string;
    portfolio: string;
    yearsExperience: string;
  }>;
  notes: string[];
  warnings: string[];
  ai: boolean;
}

type Slot = { text: string; name: string } | null;

function FilePick({
  label,
  hint,
  icon: Icon,
  value,
  onChange,
  onError,
}: {
  label: string;
  hint: string;
  icon: typeof FileText;
  value: Slot;
  onChange: (v: Slot) => void;
  onError: (msg: string) => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  async function pick(file: File) {
    setBusy(true);
    try {
      onChange(await readResumeFile(file));
    } catch (err) {
      onError(err instanceof Error ? err.message : "Could not read that file.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex items-center gap-3 rounded-lg border border-line bg-bg2 px-3 py-2.5">
      <Icon className="h-4 w-4 shrink-0 text-slate2" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-medium text-ink">{label}</p>
        <p className="truncate text-[11px] text-faint">{value ? value.name : hint}</p>
      </div>
      {value ? (
        <button onClick={() => onChange(null)} className="text-faint hover:text-ink" aria-label={`Remove ${label}`}>
          <X className="h-4 w-4" />
        </button>
      ) : (
        <button onClick={() => ref.current?.click()} className="btn-ghost text-xs" disabled={busy}>
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : "Choose file"}
        </button>
      )}
      <input
        ref={ref}
        type="file"
        accept={ACCEPTED_RESUME_TYPES}
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void pick(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}

/**
 * One click: reads GitHub + old resume + LinkedIn export, writes a master
 * resume, saves it as the active resume and fills in the profile.
 */
export default function AutoBuild({ onDone, compact = false }: { onDone?: () => void; compact?: boolean }) {
  const { profile, updateProfile, addResume } = useDashboard();
  const [github, setGithub] = useState(() => profile.apply.github.replace(/^https?:\/\/(www\.)?github\.com\//i, ""));
  const [targetRole, setTargetRole] = useState(profile.targetRole);
  const [oldResume, setOldResume] = useState<Slot>(null);
  const [linkedin, setLinkedin] = useState<Slot>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BuildResult | null>(null);

  const ready = github.trim().length > 0 || !!oldResume || !!linkedin;

  async function build() {
    setBusy(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/ai/build-resume", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          github: github.trim(),
          resume: oldResume?.text ?? "",
          linkedin: linkedin?.text ?? "",
          targetRole: targetRole.trim(),
        }),
      });
      const data = (await res.json()) as BuildResult & { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Build failed.");

      const p = data.profile ?? {};
      const keep = (cur: string, next?: string) => cur.trim() || (next ?? "").trim();
      addResume(`${(p.name || "master").replace(/\s+/g, "-").toLowerCase()}-resume.txt`, data.resume);
      updateProfile({
        name: keep(profile.name, p.name),
        headline: keep(profile.headline, p.headline),
        targetRole: targetRole.trim() || keep(profile.targetRole, p.targetRole),
        experience: p.experience ?? profile.experience,
        location: keep(profile.location, p.location),
        bio: keep(profile.bio, p.bio),
        apply: {
          ...profile.apply,
          phone: keep(profile.apply.phone, p.phone),
          linkedin: keep(profile.apply.linkedin, p.linkedin),
          github: keep(profile.apply.github, p.github),
          portfolio: keep(profile.apply.portfolio, p.portfolio),
          yearsExperience: keep(profile.apply.yearsExperience, p.yearsExperience),
        },
      });
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Build failed.");
    } finally {
      setBusy(false);
    }
  }

  const inputCls =
    "w-full rounded-lg border border-line2 bg-card px-3 py-2.5 text-sm outline-none placeholder:text-faint focus:border-pulse focus:ring-2 focus:ring-pulse/15";

  if (result) {
    return (
      <div>
        <div className="flex items-center gap-2 text-sm font-medium text-ink">
          <Check className="h-4 w-4 text-pulse" /> Resume built and saved as your active resume. Your profile is filled in.
        </div>
        {[...result.warnings, ...result.notes].length > 0 && (
          <ul className="mt-3 space-y-1.5 text-[13px] text-slate2">
            {result.warnings.map((w) => (
              <li key={w} className="flex gap-2">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500" /> {w}
              </li>
            ))}
            {result.notes.map((n) => (
              <li key={n} className="flex gap-2">
                <span className="text-pulse">•</span> {n}
              </li>
            ))}
          </ul>
        )}
        {!compact && (
          <pre className="mt-4 max-h-72 overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-bg2 p-4 font-mono text-xs leading-relaxed text-slate2">
            {result.resume}
          </pre>
        )}
        <div className="mt-4 flex gap-2">
          {onDone && (
            <button onClick={onDone} className="btn-primary">
              Continue
            </button>
          )}
          <button onClick={() => setResult(null)} className="btn-ghost text-xs">
            Build again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3 rounded-lg border border-line bg-bg2 px-3 py-2">
        <Github className="h-4 w-4 shrink-0 text-slate2" />
        <input
          className="w-full bg-transparent text-sm outline-none placeholder:text-faint"
          value={github}
          onChange={(e) => setGithub(e.target.value)}
          placeholder="GitHub username or profile URL"
        />
      </div>
      <FilePick
        label="Previous resume"
        hint="PDF, TXT or MD"
        icon={FileText}
        value={oldResume}
        onChange={setOldResume}
        onError={setError}
      />
      <FilePick
        label="LinkedIn profile PDF"
        hint="On your LinkedIn profile: Resources → Save to PDF"
        icon={Linkedin}
        value={linkedin}
        onChange={setLinkedin}
        onError={setError}
      />
      <input
        className={inputCls}
        value={targetRole}
        onChange={(e) => setTargetRole(e.target.value)}
        placeholder="Target role (optional, e.g. Backend Engineer)"
      />
      {error && <p className="text-[13px] text-cyber">{error}</p>}
      <button onClick={build} disabled={!ready || busy} className="btn-primary w-full justify-center disabled:opacity-40">
        {busy ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" /> Reading your sources and writing your resume…
          </>
        ) : (
          <>
            <Sparkles className="h-4 w-4" /> Build my resume and profile
          </>
        )}
      </button>
      <p className="text-[11px] text-faint">
        Uses only what's in your sources: nothing is invented. Takes about a minute.
      </p>
    </div>
  );
}
