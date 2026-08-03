"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { Check, LogOut, RotateCcw } from "lucide-react";
import { useDashboard } from "./Dashboard";
import { Heading, Card } from "./shared";
import type { UserProfile } from "@/lib/user-store";

const EXPERIENCE_OPTIONS: Array<{ id: UserProfile["experience"]; label: string }> = [
  { id: "entry", label: "Entry (0-2 yrs)" },
  { id: "mid", label: "Mid (2-5 yrs)" },
  { id: "senior", label: "Senior (5-9 yrs)" },
  { id: "lead", label: "Lead / Manager (9+ yrs)" },
];

const WORK_MODES: Array<UserProfile["workModes"][number]> = ["remote", "hybrid", "onsite"];
const PLATFORM_OPTIONS = ["linkedin", "naukri", "indeed", "glassdoor", "wellfound", "cutshort", "remoteok"];

export default function ProfileTab() {
  const { email, image, profile, updateProfile, resumes, jobs, tracker, resetWorkspace } = useDashboard();
  const [form, setForm] = useState<UserProfile>(profile);
  const [saved, setSaved] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  function save() {
    updateProfile(form);
    setSaved(true);
    setTimeout(() => setSaved(false), 1600);
  }

  function toggleList(key: "workModes" | "platforms", value: string) {
    setForm((prev) => {
      const list = prev[key] as string[];
      return {
        ...prev,
        [key]: list.includes(value) ? list.filter((x) => x !== value) : [...list, value],
      };
    });
  }

  const inputCls =
    "w-full rounded-lg border border-line bg-bg2 px-3 py-2.5 text-sm outline-none placeholder:text-faint focus:border-pulse/50";
  const labelCls = "mb-1 block text-[11px] uppercase tracking-widest text-faint";

  return (
    <div>
      <Heading eyebrow="// profile" title="Your profile" sub="CareerNorth uses this to personalize matches and insights." />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <p className="eyebrow">// basics</p>
          <div className="mt-4 space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Name</label>
                <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Your name" />
              </div>
              <div>
                <label className={labelCls}>Location</label>
                <input className={inputCls} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Bangalore, IN" />
              </div>
            </div>
            <div>
              <label className={labelCls}>Headline</label>
              <input className={inputCls} value={form.headline} onChange={(e) => setForm({ ...form, headline: e.target.value })} placeholder="Full-stack engineer with 4+ years of experience" />
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Target role</label>
                <input className={inputCls} value={form.targetRole} onChange={(e) => setForm({ ...form, targetRole: e.target.value })} placeholder="Senior Backend Engineer" />
              </div>
              <div>
                <label className={labelCls}>Experience level</label>
                <select className={inputCls} value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value as UserProfile["experience"] })}>
                  {EXPERIENCE_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>Bio</label>
              <textarea className={`${inputCls} h-20 resize-none`} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} placeholder="A short pitch recruiters see first." />
            </div>
          </div>

          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <div>
              <p className={labelCls}>Work mode</p>
              <div className="flex flex-wrap gap-2">
                {WORK_MODES.map((m) => (
                  <button
                    key={m}
                    onClick={() => toggleList("workModes", m)}
                    className={`rounded-lg border px-3 py-1.5 text-xs capitalize transition-colors ${
                      form.workModes.includes(m)
                        ? "border-pulse/40 bg-pulse/10 font-medium text-pulse"
                        : "border-line bg-bg2 text-slate2 hover:text-ink"
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <p className={labelCls}>Search platforms</p>
              <div className="flex flex-wrap gap-2">
                {PLATFORM_OPTIONS.map((p) => (
                  <button
                    key={p}
                    onClick={() => toggleList("platforms", p)}
                    className={`rounded-lg border px-3 py-1.5 font-mono text-[11px] transition-colors ${
                      form.platforms.includes(p)
                        ? "border-pulse/40 bg-pulse/10 font-medium text-pulse"
                        : "border-line bg-bg2 text-slate2 hover:text-ink"
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button onClick={save} className="btn-primary mt-6">
            {saved ? <Check className="h-4 w-4" /> : null}
            {saved ? "Saved" : "Save profile"}
          </button>
        </Card>

        <div className="space-y-5">
          <Card>
            <p className="eyebrow">// workspace</p>
            <div className="mt-3 grid grid-cols-3 gap-3 text-center">
              {[
                ["Resumes", resumes.length],
                ["Jobs", jobs.length],
                ["Tracked", tracker.length],
              ].map(([l, n]) => (
                <div key={l as string} className="rounded-xl bg-bg2 py-3">
                  <div className="font-display text-2xl font-bold text-gradient">{n as number}</div>
                  <div className="mt-0.5 text-[10px] uppercase tracking-widest text-faint">{l as string}</div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate2">
              Data is stored privately in your browser, scoped to this account (<span className="font-mono text-faint">{email}</span>).
              Signing out does not delete it.
            </p>
          </Card>

          <Card>
            <p className="eyebrow">// danger zone</p>
            {confirmReset ? (
              <div className="mt-3 rounded-xl border border-cyber/25 bg-cyber/5 p-4">
                <p className="text-sm font-medium text-cyber">Reset your whole workspace?</p>
                <p className="mt-1 text-xs text-slate2">
                  This removes all resumes, jobs, and tracker entries for this account. This cannot be undone.
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={() => { resetWorkspace(); setConfirmReset(false); }} className="rounded-lg bg-cyber px-3 py-2 text-xs font-semibold text-white hover:opacity-90">
                    Yes, reset everything
                  </button>
                  <button onClick={() => setConfirmReset(false)} className="btn-ghost text-xs">
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={() => setConfirmReset(true)} className="btn-ghost mt-3 gap-2 text-xs text-cyber">
                <RotateCcw className="h-3.5 w-3.5" /> Reset my workspace
              </button>
            )}
          </Card>

          <Card>
            <p className="eyebrow">// account</p>
            <div className="mt-3 flex items-center gap-3 rounded-xl bg-bg2 p-3">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt="" className="h-9 w-9 rounded-full object-cover ring-1 ring-line" />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-pulse to-north text-xs font-semibold text-white">
                  {(form.name[0] ?? (email[0] ?? "U")).toUpperCase()}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{form.name || email}</p>
                <p className="truncate text-xs text-slate2">{email}</p>
              </div>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/" })}
              className="btn-ghost mt-4 w-full gap-2"
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </Card>
        </div>
      </div>
    </div>
  );
}
