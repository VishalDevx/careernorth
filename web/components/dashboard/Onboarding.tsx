"use client";

import { useState } from "react";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { ArrowRight, ArrowLeft, Check, LogOut } from "lucide-react";
import { LogoMark } from "@/components/Logo";
import { useDashboard } from "./Dashboard";
import AutoBuild from "./AutoBuild";
import type { UserProfile } from "@/lib/user-store";

const EXPERIENCE_OPTIONS: Array<{ id: UserProfile["experience"]; label: string }> = [
  { id: "entry", label: "Entry · 0-2 yrs" },
  { id: "mid", label: "Mid · 2-5 yrs" },
  { id: "senior", label: "Senior · 5-9 yrs" },
  { id: "lead", label: "Lead / Manager · 9+ yrs" },
];

const WORK_MODES: Array<{ id: UserProfile["workModes"][number]; label: string; hint: string }> = [
  { id: "remote", label: "Remote", hint: "Work from anywhere" },
  { id: "hybrid", label: "Hybrid", hint: "Mix of office & home" },
  { id: "onsite", label: "On-site", hint: "In the office" },
];

const PLATFORMS = ["linkedin", "naukri", "indeed", "glassdoor", "wellfound", "cutshort", "remoteok", "instahyre"];

const STEPS = ["Import", "Profile", "Role", "Preferences"];

export default function Onboarding() {
  const { email, name, profile, updateProfile } = useDashboard();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<UserProfile>({ ...profile, name: profile.name || name });

  function canContinue(): boolean {
    if (step === 1) return form.name.trim().length > 0;
    if (step === 2) return form.targetRole.trim().length > 0;
    return true;
  }

  function toggle(list: "workModes" | "platforms", value: string) {
    setForm((prev) => {
      const arr = prev[list] as string[];
      return {
        ...prev,
        [list]: arr.includes(value) ? arr.filter((x) => x !== value) : [...arr, value],
      };
    });
  }

  function finish() {
    updateProfile({ ...form, onboarded: true }, true);
  }

  const inputCls =
    "w-full rounded-lg border border-line2 bg-card px-3 py-2.5 text-sm outline-none placeholder:text-faint focus:border-pulse focus:ring-2 focus:ring-pulse/15";
  const labelCls = "mb-1.5 block text-[13px] font-medium text-slate2";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-10">
      <div className="glow-blob left-[-10%] top-[-10%] h-[380px] w-[380px] bg-pulse/15" />
      <div className="glow-blob bottom-[-15%] right-[-10%] h-[420px] w-[420px] bg-north/15" />

      <div className="relative z-10 w-full max-w-lg">
        {/* Progress */}
        <div className="mb-8 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <LogoMark size={28} />
            <span className="hidden text-[16px] font-semibold tracking-[-0.02em] sm:block">CareerNorth</span>
          </Link>
          <div className="flex items-center gap-2">
            {STEPS.map((s, i) => (
              <div key={s} className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-semibold transition-colors ${
 i <= step ? "bg-pulse text-white" : "bg-bg2 text-faint"
 }`}
                >
                  {i < step ? <Check className="h-3 w-3" /> : i + 1}
                </span>
                <span className={`hidden text-xs sm:block ${i <= step ? "text-ink" : "text-faint"}`}>{s}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-card p-8">
          {step === 0 && (
            <div>
              <p className="eyebrow">Let's set you up</p>
              <h1 className="mt-1 font-serif text-[32px] leading-tight tracking-[-0.01em]">
                Build everything for me
              </h1>
              <p className="mt-2 text-sm text-slate2">
                Give us your GitHub, an old resume and your LinkedIn PDF (any one is enough). We write your resume
                and fill in your profile, and you go straight to matched jobs.
              </p>
              <div className="mt-6">
                <AutoBuild compact onDone={() => updateProfile({}, true)} />
              </div>
              <button onClick={() => setStep(1)} className="mt-4 text-xs text-slate2 underline-offset-2 hover:underline">
                Fill in my profile by hand instead
              </button>
            </div>
          )}

          {step === 1 && (
            <div>
              <p className="eyebrow">About you</p>
              <h1 className="mt-1 font-serif text-[32px] leading-tight tracking-[-0.01em]">
                Welcome to CareerNorth
              </h1>
              <p className="mt-2 text-sm text-slate2">
                Two minutes to set up your workspace. This personalizes every match and insight.
              </p>
              <div className="mt-6 space-y-4">
                <div>
                  <label className={labelCls}>Your name</label>
                  <input
                    autoFocus
                    className={inputCls}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder={name || "e.g. Vishal Sharma"}
                  />
                </div>
                <div>
                  <label className={labelCls}>Headline</label>
                  <input
                    className={inputCls}
                    value={form.headline}
                    onChange={(e) => setForm({ ...form, headline: e.target.value })}
                    placeholder="Full-stack engineer with 4+ years of experience"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <p className="eyebrow">What are you hunting for</p>
              <h1 className="mt-1 font-serif text-[32px] leading-tight tracking-[-0.01em]">Target role</h1>
              <div className="mt-6 space-y-4">
                <div>
                  <label className={labelCls}>Role you want next</label>
                  <input
                    autoFocus
                    className={inputCls}
                    value={form.targetRole}
                    onChange={(e) => setForm({ ...form, targetRole: e.target.value })}
                    placeholder="e.g. Senior Backend Engineer"
                  />
                </div>
                <div>
                  <label className={labelCls}>Experience level</label>
                  <div className="grid grid-cols-2 gap-2">
                    {EXPERIENCE_OPTIONS.map((o) => (
                      <button
                        key={o.id}
                        onClick={() => setForm({ ...form, experience: o.id })}
                        className={`rounded-lg border px-3 py-2.5 text-left text-xs transition-colors ${
 form.experience === o.id
 ? "border-pulse/40 bg-pulse/10 font-medium text-pulse"
 : "border-line bg-bg2 text-slate2 hover:text-ink"
 }`}
                      >
                        {o.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Location</label>
                  <input
                    className={inputCls}
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="Bangalore, IN"
                  />
                </div>
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <p className="eyebrow">Preferences</p>
              <h1 className="mt-1 font-serif text-[32px] leading-tight tracking-[-0.01em]">Work mode & platforms</h1>
              <div className="mt-6 space-y-6">
                <div>
                  <label className={labelCls}>Work mode</label>
                  <div className="grid grid-cols-3 gap-2">
                    {WORK_MODES.map((m) => (
                      <button
                        key={m.id}
                        onClick={() => toggle("workModes", m.id)}
                        className={`rounded-lg border px-2 py-3 text-center transition-colors ${
 form.workModes.includes(m.id)
 ? "border-pulse/40 bg-pulse/10"
 : "border-line bg-bg2 hover:text-ink"
 }`}
                      >
                        <p className={`text-sm font-medium ${form.workModes.includes(m.id) ? "text-pulse" : "text-ink"}`}>
                          {m.label}
                        </p>
                        <p className="mt-0.5 text-[10px] text-faint">{m.hint}</p>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className={labelCls}>Platforms you apply on</label>
                  <div className="flex flex-wrap gap-2">
                    {PLATFORMS.map((p) => (
                      <button
                        key={p}
                        onClick={() => toggle("platforms", p)}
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
            </div>
          )}

          <div className="mt-8 flex items-center justify-between gap-3">
            {step > 0 ? (
              <button onClick={() => setStep((s) => s - 1)} className="btn-ghost">
                <ArrowLeft className="h-4 w-4" /> Back
              </button>
            ) : (
              <span className="text-xs text-faint">
                Signed in as <span className="text-slate2">{email}</span>
              </span>
            )}

            {step === 0 ? null : step < STEPS.length - 1 ? (
              <button
                onClick={() => canContinue() && setStep((s) => s + 1)}
                disabled={!canContinue()}
                className="btn-primary disabled:opacity-40"
              >
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button onClick={finish} className="btn-primary">
                <Check className="h-4 w-4" /> Finish setup
              </button>
            )}
          </div>

          <button
            onClick={() => signOut({ callbackUrl: "/" })}
            className="mt-5 inline-flex items-center gap-1.5 text-xs text-faint transition-colors hover:text-cyber"
          >
            <LogOut className="h-3 w-3" /> Sign out instead
          </button>
        </div>
      </div>
    </main>
  );
}
