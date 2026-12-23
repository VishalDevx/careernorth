"use client";

import { useRef, useState } from "react";
import {
  Upload,
  Loader2,
  FileText,
  Hammer,
  Plus,
  Trash2,
  Eye,
  X,
} from "lucide-react";
import { readResumeFile, useDropzone } from "@/lib/resume-file";
import { useDashboard } from "./Dashboard";
import AutoBuild from "./AutoBuild";
import { Heading, EmptyState, CopyButton, Card } from "./shared";
import { formatDate } from "@/lib/user-store";

interface BuilderState {
  name: string;
  email: string;
  phone: string;
  location: string;
  links: string;
  summary: string;
  skills: string;
  experience: Array<{
    id: number;
    title: string;
    company: string;
    period: string;
    bullets: string;
  }>;
  education: Array<{ id: number; degree: string; school: string; year: string }>;
}

const BLANK: BuilderState = {
  name: "",
  email: "",
  phone: "",
  location: "",
  links: "",
  summary: "",
  skills: "",
  experience: [{ id: 1, title: "", company: "", period: "", bullets: "" }],
  education: [{ id: 1, degree: "", school: "", year: "" }],
};

function buildResumeText(s: BuilderState): string {
  const out: string[] = [];
  if (s.name.trim()) out.push(s.name.trim());
  if (s.email.trim()) out.push(s.email.trim());
  if (s.phone.trim()) out.push(s.phone.trim());
  if (s.location.trim()) out.push(s.location.trim());
  if (s.links.trim()) out.push(s.links.trim());
  out.push("");

  if (s.summary.trim()) {
    out.push("SUMMARY", s.summary.trim(), "");
  }
  out.push("EXPERIENCE");
  for (const e of s.experience) {
    const line = [e.title.trim(), e.company.trim(), e.period.trim()]
      .filter(Boolean)
      .join(" — ");
    if (line) out.push(line);
    for (const b of e.bullets.split("\n")) {
      const t = b.trim();
      if (t) out.push(`  - ${t}`);
    }
    out.push("");
  }
  out.push("EDUCATION");
  for (const e of s.education) {
    const line = [e.degree.trim(), e.school.trim(), e.year.trim()]
      .filter(Boolean)
      .join(", ");
    if (line) out.push(line);
  }
  out.push("");
  out.push("SKILLS");
  out.push(s.skills.trim());

  return out.filter((l, i) => !(l === "" && (out[i - 1] === "" || i === out.length - 1))).join("\n");
}

export default function ResumesTab() {
  const { resumes, activeResume, parsed, addResume, setActiveResume, removeResume } = useDashboard();
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [builder, setBuilder] = useState<BuilderState>(BLANK);
  const [showPreview, setShowPreview] = useState(false);

  async function handleFile(file: File) {
    setBusy(true);
    setError(null);
    try {
      const { text, name } = await readResumeFile(file);
      if (text.trim().length < 40) throw new Error("The file looks empty.");
      addResume(name, text);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not read that file.");
    } finally {
      setBusy(false);
    }
  }

  const { onDrop, onDragOver, onSelect, openPicker } = useDropzone(handleFile, inputRef);

  function saveBuilder() {
    const text = buildResumeText(builder);
    if (text.trim().length < 40) {
      setError("Add a bit more content before saving the resume.");
      return;
    }
    const name = builder.name.trim() || "untitled-resume.txt";
    addResume(name.endsWith(".txt") ? name : `${name}.txt`, text);
    setBuilder(BLANK);
    setShowPreview(false);
  }

  const previewText = activeResume?.text ?? buildResumeText(builder);

  function setExp(id: number, patch: Partial<BuilderState["experience"][number]>) {
    setBuilder((prev) => ({
      ...prev,
      experience: prev.experience.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  }
  function setEdu(id: number, patch: Partial<BuilderState["education"][number]>) {
    setBuilder((prev) => ({
      ...prev,
      education: prev.education.map((e) => (e.id === id ? { ...e, ...patch } : e)),
    }));
  }

  const inputCls =
    "w-full rounded-lg border border-line2 bg-card px-3 py-2 text-sm outline-none placeholder:text-faint focus:border-pulse focus:ring-2 focus:ring-pulse/15";
  const labelCls = "mb-1.5 block text-[13px] font-medium text-slate2";

  return (
    <div>
      <Heading
        eyebrow="Resumes"
        title="Your resumes"
        sub="Upload a file, build one from scratch, or switch between saved versions. Every score and application is based on the active resume."
      />

      <Card className="mb-6">
        <div className="mb-4">
          <p className="eyebrow">Automatic</p>
          <p className="mt-1 font-serif text-xl text-ink">Build my resume from GitHub, LinkedIn and an old resume</p>
          <p className="mt-1 text-sm text-slate2">
            Any one source works. The result is saved as a new active resume and missing profile fields are filled in.
          </p>
        </div>
        <AutoBuild />
      </Card>

      {resumes.length === 0 && !activeResume ? (
        <EmptyState
          title="No resumes yet"
          body="Upload a PDF or text resume, or use the builder below to create one."
        />
      ) : (
        <Card className="mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-pulse/10 text-pulse">
              <FileText className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <p className="truncate font-medium">{activeResume?.name}</p>
                <span className="rounded-md bg-pulse/10 px-2 py-0.5 text-[10px] font-medium text-pulse">
                  active
                </span>
              </div>
              <p className="text-xs text-slate2">
                {parsed?.wordCount ?? 0} words · {parsed?.skills.length ?? 0} skills ·{" "}
                {parsed?.sections.length ?? 0} sections
                {activeResume && ` · saved ${formatDate(activeResume.createdAt)}`}
              </p>
            </div>
            <CopyButton text={activeResume?.text ?? ""} />
            <button
              onClick={() => setShowPreview((v) => !v)}
              className="btn-ghost gap-1.5 text-xs"
            >
              {showPreview ? <Eye className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5" />}
              {showPreview ? "Hide preview" : "Preview"}
            </button>
          </div>

          {showPreview && (
            <pre className="mt-4 max-h-80 overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-bg2 p-4 font-mono text-xs leading-relaxed text-slate2">
              {previewText}
            </pre>
          )}
        </Card>
      )}

      {/* History */}
      {resumes.length > 0 && (
        <div className="mb-6">
          <p className="eyebrow">History</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {resumes.map((r) => (
              <div
                key={r.id}
                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
 r.id === activeResume?.id
 ? "border-pulse/40 bg-pulse/5 text-ink"
 : "border-line bg-card text-slate2 hover:text-ink"
 }`}
              >
                <button onClick={() => setActiveResume(r.id)} className="max-w-52 truncate">
                  {r.name}
                  <span className="ml-2 text-[11.5px] text-faint">
                    {formatDate(r.createdAt)}
                  </span>
                </button>
                {r.id !== activeResume?.id && (
                  <button
                    onClick={() => removeResume(r.id)}
                    className="text-faint transition-colors hover:text-pulse"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Upload */}
        <Card>
          <div className="flex items-center gap-2">
            <Upload className="h-4 w-4 text-pulse" />
            <p className="eyebrow">Upload a file</p>
          </div>
          <div
            onDrop={onDrop}
            onDragOver={onDragOver}
            onClick={openPicker}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === "Enter" && openPicker()}
            className="group mt-4 flex cursor-pointer flex-col items-center rounded-xl border-2 border-dashed border-line2 bg-bg2/60 px-6 py-10 text-center transition-colors hover:border-pulse/50"
          >
            <input ref={inputRef} type="file" accept=".pdf,.txt,.md" className="hidden" onChange={onSelect} />
            {busy ? (
              <Loader2 className="h-7 w-7 animate-spin text-pulse" />
            ) : (
              <>
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-pulse text-white transition-transform group-">
                  <Upload className="h-5 w-5" />
                </div>
                <p className="font-medium">Drag & drop your resume</p>
                <p className="mt-1 text-sm text-slate2">or click to browse · PDF / TXT / MD</p>
              </>
            )}
          </div>
          {error && <p className="mt-3 text-xs text-cyber">{error}</p>}
        </Card>

        {/* Builder */}
        <Card>
          <div className="flex items-center gap-2">
            <Hammer className="h-4 w-4 text-pulse" />
            <p className="eyebrow">Build from scratch</p>
          </div>

          <div className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Full name</label>
                <input className={inputCls} value={builder.name} onChange={(e) => setBuilder({ ...builder, name: e.target.value })} placeholder="Vishal Sharma" />
              </div>
              <div>
                <label className={labelCls}>Email</label>
                <input className={inputCls} type="email" value={builder.email} onChange={(e) => setBuilder({ ...builder, email: e.target.value })} placeholder="you@example.com" />
              </div>
              <div>
                <label className={labelCls}>Phone</label>
                <input className={inputCls} value={builder.phone} onChange={(e) => setBuilder({ ...builder, phone: e.target.value })} placeholder="+91 98765 43210" />
              </div>
              <div>
                <label className={labelCls}>Location</label>
                <input className={inputCls} value={builder.location} onChange={(e) => setBuilder({ ...builder, location: e.target.value })} placeholder="Bangalore, IN" />
              </div>
            </div>
            <div>
              <label className={labelCls}>Links</label>
              <input className={inputCls} value={builder.links} onChange={(e) => setBuilder({ ...builder, links: e.target.value })} placeholder="github.com/you · linkedin.com/in/you" />
            </div>
            <div>
              <label className={labelCls}>Summary</label>
              <textarea className={`${inputCls} h-20 resize-none`} value={builder.summary} onChange={(e) => setBuilder({ ...builder, summary: e.target.value })} placeholder="Full-stack engineer with 4+ years building web products with TypeScript, React, Next.js and Node." />
            </div>

            {/* Experience */}
            <div>
              <div className="flex items-center justify-between">
                <label className={labelCls}>Experience</label>
                <button onClick={() => setBuilder((p) => ({ ...p, experience: [...p.experience, { id: Date.now(), title: "", company: "", period: "", bullets: "" }] }))} className="text-xs font-medium text-pulse hover:underline">
                  + Add role
                </button>
              </div>
              <div className="mt-2 space-y-3">
                {builder.experience.map((e) => (
                  <div key={e.id} className="rounded-xl border border-line bg-bg2/50 p-3">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <input className={inputCls} value={e.title} onChange={(ev) => setExp(e.id, { title: ev.target.value })} placeholder="Title (e.g. Senior Frontend Engineer)" />
                      <input className={inputCls} value={e.company} onChange={(ev) => setExp(e.id, { company: ev.target.value })} placeholder="Company" />
                      <input className={inputCls} value={e.period} onChange={(ev) => setExp(e.id, { period: ev.target.value })} placeholder="2022 - 2024" />
                    </div>
                    <div className="mt-2 flex gap-2">
                      <textarea className={`${inputCls} h-16 resize-none`} value={e.bullets} onChange={(ev) => setExp(e.id, { bullets: ev.target.value })} placeholder={"One bullet per line:\n- Built a dashboard used by 12k users\n- Cut load time 60%"} />
                      <button onClick={() => setBuilder((p) => ({ ...p, experience: p.experience.filter((x) => x.id !== e.id) }))} className="shrink-0 self-start rounded-lg border border-line p-2 text-faint transition-colors hover:border-cyber/40 hover:text-cyber" title="Remove role">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Education */}
            <div>
              <div className="flex items-center justify-between">
                <label className={labelCls}>Education</label>
                <button onClick={() => setBuilder((p) => ({ ...p, education: [...p.education, { id: Date.now(), degree: "", school: "", year: "" }] }))} className="text-xs font-medium text-pulse hover:underline">
                  + Add education
                </button>
              </div>
              <div className="mt-2 space-y-2">
                {builder.education.map((e) => (
                  <div key={e.id} className="flex items-center gap-2">
                    <input className={inputCls} value={e.degree} onChange={(ev) => setEdu(e.id, { degree: ev.target.value })} placeholder="B.Tech Computer Science" />
                    <input className={inputCls} value={e.school} onChange={(ev) => setEdu(e.id, { school: ev.target.value })} placeholder="School / University" />
                    <input className={inputCls} value={e.year} onChange={(ev) => setEdu(e.id, { year: ev.target.value })} placeholder="2020" />
                    <button onClick={() => setBuilder((p) => ({ ...p, education: p.education.filter((x) => x.id !== e.id) }))} className="shrink-0 rounded-lg border border-line p-2 text-faint transition-colors hover:border-cyber/40 hover:text-cyber">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <label className={labelCls}>Skills</label>
              <input className={inputCls} value={builder.skills} onChange={(e) => setBuilder({ ...builder, skills: e.target.value })} placeholder="TypeScript, React, Next.js, Node, PostgreSQL, Docker" />
            </div>

            <button onClick={saveBuilder} className="btn-primary w-full">
              <Plus className="h-4 w-4" /> Save as new resume
            </button>
          </div>
        </Card>
      </div>
    </div>
  );
}
