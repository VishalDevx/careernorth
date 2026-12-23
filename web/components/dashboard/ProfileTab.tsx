"use client";

import { useMemo, useState } from "react";
import { signOut } from "next-auth/react";
import { Check, LogOut, RotateCcw } from "lucide-react";
import { useDashboard } from "./Dashboard";
import AutofillCard from "./AutofillCard";
import { Heading, Card } from "./shared";
import type { ApplyDetails, UserProfile } from "@/lib/user-store";

const EXPERIENCE_OPTIONS: Array<{ id: UserProfile["experience"]; label: string }> = [
  { id: "entry", label: "Entry (0-2 yrs)" },
  { id: "mid", label: "Mid (2-5 yrs)" },
  { id: "senior", label: "Senior (5-9 yrs)" },
  { id: "lead", label: "Lead / Manager (9+ yrs)" },
];

const WORK_MODES: Array<UserProfile["workModes"][number]> = ["remote", "hybrid", "onsite"];
const PLATFORM_OPTIONS = ["linkedin", "naukri", "indeed", "glassdoor", "wellfound", "cutshort", "remoteok"];

export default function ProfileTab() {
  const { email, image, profile, updateProfile, resumes, jobs, tracker, resetWorkspace, parsed } = useDashboard();
  // Prefill application details from the active resume where the user left them blank.
  const fromResume = useMemo<Partial<ApplyDetails>>(() => {
    if (!parsed) return {};
    const link = (re: RegExp) => parsed.links.find((l) => re.test(l)) ?? "";
    return {
      phone: parsed.phone ?? "",
      linkedin: link(/linkedin\./i),
      github: link(/github\./i),
      portfolio: parsed.links.find((l) => !/linkedin\.|github\./i.test(l)) ?? "",
      yearsExperience: parsed.yearsExperience ? String(Math.floor(parsed.yearsExperience)) : "",
    };
  }, [parsed]);
  const [form, setForm] = useState<UserProfile>(() => ({
    ...profile,
    apply: Object.fromEntries(
      Object.entries(profile.apply).map(([k, v]) => [k, v || (fromResume as Record<string, string>)[k] || v]),
    ) as unknown as ApplyDetails,
  }));
  const setApply = (patch: Partial<ApplyDetails>) => setForm((f) => ({ ...f, apply: { ...f.apply, ...patch } }));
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
    "w-full rounded-lg border border-line2 bg-card px-3 py-2.5 text-sm outline-none placeholder:text-faint focus:border-pulse focus:ring-2 focus:ring-pulse/15";
  const labelCls = "mb-1.5 block text-[13px] font-medium text-slate2";

  return (
    <div>
      <Heading eyebrow="Profile" title="Your profile" sub="CareerNorth uses this to personalize matches and insights." />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <p className="eyebrow">Basics</p>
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
                    className={`rounded-lg border px-3 py-1.5 text-[12px] transition-colors ${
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
            <p className="eyebrow">Workspace</p>
            <div className="mt-3 grid grid-cols-3 gap-3 text-center">
              {[
                ["Resumes", resumes.length],
                ["Jobs", jobs.length],
                ["Tracked", tracker.length],
              ].map(([l, n]) => (
                <div key={l as string} className="rounded-xl bg-bg2 py-3">
                  <div className="font-serif text-[30px] leading-none text-north">{n as number}</div>
                  <div className="mt-0.5 text-[10px] text-faint">{l as string}</div>
                </div>
              ))}
            </div>
            <p className="mt-4 text-xs leading-relaxed text-slate2">
              Your data is scoped to this account (<span className="font-mono text-faint">{email}</span>) and kept in this
              browser, plus your account database when sync is on. Signing out does not delete it.
            </p>
          </Card>

          <Card>
            <p className="eyebrow">Danger zone</p>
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
            <p className="eyebrow">Account</p>
            <div className="mt-3 flex items-center gap-3 rounded-xl bg-bg2 p-3">
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={image} alt="" className="h-9 w-9 rounded-full object-cover ring-1 ring-line" />
              ) : (
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-pulse text-xs font-semibold text-white">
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

      <Card className="mt-5">
        <p className="eyebrow">Application details</p>
        <p className="mt-1.5 text-sm text-slate2">
          Fill these once. Every apply kit uses them to pre-write the answers job forms ask for.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(
            [
              ["phone", "Phone", "+91 98765 43210"],
              ["linkedin", "LinkedIn URL", "linkedin.com/in/you"],
              ["github", "GitHub URL", "github.com/you"],
              ["portfolio", "Portfolio / website", "you.dev"],
              ["yearsExperience", "Years of experience", "4"],
              ["noticePeriod", "Notice period", "30 days / Immediate"],
              ["currentSalary", "Current salary (CTC)", "₹18 LPA"],
              ["expectedSalary", "Expected salary", "₹25 LPA / negotiable"],
              ["workAuthorization", "Work authorization", "Indian citizen; no sponsorship needed"],
              ["languages", "Languages you work in", "English, Hindi"],
              ["pronouns", "Pronouns (optional)", ""],
            ] as Array<[keyof ApplyDetails, string, string]>
          ).map(([key, label, ph]) => (
            <div key={key}>
              <label className={labelCls}>{label}</label>
              <input
                className={inputCls}
                value={form.apply[key] as string}
                onChange={(e) => setApply({ [key]: e.target.value } as Partial<ApplyDetails>)}
                placeholder={ph}
              />
            </div>
          ))}
          <div>
            <label className={labelCls}>Open to relocation</label>
            <select
              className={inputCls}
              value={form.apply.relocate}
              onChange={(e) => setApply({ relocate: e.target.value as ApplyDetails["relocate"] })}
            >
              <option value="yes">Yes</option>
              <option value="depends">Depends on the role</option>
              <option value="no">No</option>
            </select>
          </div>
        </div>
        <button onClick={save} className="btn-primary mt-5">
          {saved ? <Check className="h-4 w-4" /> : null}
          {saved ? "Saved" : "Save application details"}
        </button>
      </Card>

      <AutofillCard />
    </div>
  );
}
