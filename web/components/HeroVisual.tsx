import { LogoMark } from "@/components/Logo";
import {
  LayoutDashboard,
  FileText,
  Search,
  KanbanSquare,
  GraduationCap,
  UserCircle,
  TrendingUp,
  Target,
  CheckCircle2,
  Sparkles,
  Zap,
  Building2,
  CalendarCheck,
  ArrowUpRight,
} from "lucide-react";

const NAV_ICONS = [
  LayoutDashboard,
  FileText,
  Search,
  KanbanSquare,
  GraduationCap,
  UserCircle,
];

const JOBS = [
  {
    role: "Senior Frontend Engineer",
    company: "Nimbus Cloud",
    skills: ["React", "TypeScript", "Next.js"],
    fit: 94,
    color: "#16a34a",
  },
  {
    role: "Full-Stack Engineer",
    company: "FlowForge Labs",
    skills: ["Node", "GraphQL", "Postgres"],
    fit: 88,
    color: "#3b82f6",
  },
  {
    role: "Product Engineer",
    company: "Pulse Studio",
    skills: ["Tailwind", "Rust", "Vite"],
    fit: 81,
    color: "#2563eb",
  },
];

function ScoreRing({ value, size = 96 }: { value: number; size?: number }) {
  const stroke = 8;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (value / 100) * c;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
      <defs>
        <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="55%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#2563eb" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#e7e8ea" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="url(#ringGrad)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={offset}
      />
    </svg>
  );
}

export default function HeroVisual() {
  return (
    <div className="relative mx-auto w-full max-w-4xl select-none" aria-hidden>
      {/* Glow behind the window */}
      <div className="glow-blob left-1/2 top-1/2 h-[360px] w-[560px] -translate-x-1/2 -translate-y-1/2 bg-pulse/16" />

      {/* Grid backdrop */}
      <div className="dot-grid absolute inset-0 -z-10 rounded-3xl opacity-60" />

      {/* Browser window */}
      <div className="gradient-border relative overflow-hidden rounded-2xl bg-card shadow-[0_30px_80px_rgba(16,24,40,0.16)]">
        {/* Shimmer sweep */}
        <div className="animate-shimmer pointer-events-none absolute inset-y-0 left-0 z-10 w-1/3 bg-gradient-to-r from-transparent via-white/20 to-transparent" />

        {/* Chrome bar */}
        <div className="flex items-center gap-3 border-b border-line bg-bg2/80 px-4 py-3">
          <div className="flex gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#16a34a]" />
          </div>
          <div className="mx-auto flex w-64 items-center justify-center gap-1.5 rounded-md bg-card px-3 py-1 text-[11px] text-faint">
            <svg viewBox="0 0 24 24" className="h-3 w-3 fill-current opacity-70"><path d="M10.2 4.9c.6-.2 1.1-.2 1.7-.2a9 9 0 1 1-8 5.1c.2-.5.5-1 .8-1.4.3.5.8.9 1.4 1 .6.2 1.1 0 1.5-.4l2.6-3.1c.4-.6.6-1 .7-1.6z" /></svg>
            careernorth.app/dashboard
          </div>
          <span className="hidden h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-pulse to-north text-[9px] font-bold text-white sm:flex">
            VS
          </span>
        </div>

        {/* Window body */}
        <div className="flex">
          {/* Sidebar */}
          <div className="hidden w-14 flex-col items-center gap-1 border-r border-line bg-card/60 py-4 sm:flex">
            <LogoMark size={32} />
            {NAV_ICONS.map((Icon, i) => (
              <span
                key={i}
                className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                  i === 0 ? "bg-pulse/10 text-pulse" : "text-faint"
                }`}
              >
                <Icon className="h-4 w-4" />
              </span>
            ))}
          </div>

          {/* Main */}
          <div className="relative flex-1 bg-bg/60 p-5 sm:p-6">
            {/* Header */}
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-pulse">
                  // overview
                </p>
                <p className="mt-0.5 font-display text-base font-bold text-ink">
                  Welcome back, Vishal
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="hidden items-center gap-1.5 rounded-md bg-pulse/10 px-2 py-1 text-[10px] font-medium text-pulse md:flex">
                  <Zap className="h-3 w-3" /> 4 tailored drafts
                </span>
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-pulse to-north text-[10px] font-bold text-white">
                  V
                </span>
              </div>
            </div>

            {/* Stats */}
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                ["3", "Resumes"],
                ["12", "Jobs scored"],
                ["4", "In pipeline"],
              ].map(([v, l]) => (
                <div key={l} className="rounded-xl border border-line bg-card px-3 py-2.5">
                  <div className="font-display text-lg font-bold text-gradient">{v}</div>
                  <div className="mt-0.5 text-[9px] uppercase tracking-[0.14em] text-faint">{l}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-[auto_1fr]">
              {/* Score ring */}
              <div className="flex flex-col items-center rounded-xl border border-line bg-card p-4">
                <div className="relative flex items-center justify-center">
                  <ScoreRing value={86} size={104} />
                  <div className="absolute flex flex-col items-center">
                    <span className="font-display text-2xl font-bold text-ink">86</span>
                    <span className="text-[9px] font-medium uppercase tracking-[0.14em] text-[#16a34a]">
                      Strong
                    </span>
                  </div>
                </div>
                <p className="mt-2 flex items-center gap-1 text-[10px] font-medium text-north">
                  <TrendingUp className="h-3 w-3" /> +12 this month
                </p>
                {/* Mini bars */}
                <div className="mt-2 w-full space-y-1.5">
                  {[
                    ["Keywords", 92],
                    ["Sections", 100],
                    ["Bullets", 78],
                  ].map(([label, w]) => (
                    <div key={label as string}>
                      <div className="mb-0.5 flex justify-between text-[8px] text-faint">
                        <span>{label}</span>
                      </div>
                      <div className="h-1 overflow-hidden rounded-full bg-line">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-pulse to-north"
                          style={{ width: `${w}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Job cards */}
              <div className="space-y-2.5">
                {JOBS.map((j) => (
                  <div
                    key={j.role}
                    className="flex items-center gap-3 rounded-xl border border-line bg-card px-3 py-2.5 transition-transform hover:-translate-y-0.5"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-bg2">
                      <Building2 className="h-4 w-4 text-slate2" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[11px] font-semibold text-ink">{j.role}</p>
                      <p className="truncate text-[10px] text-faint">{j.company}</p>
                      <div className="mt-1 flex gap-1">
                        {j.skills.map((s) => (
                          <span
                            key={s}
                            className="rounded bg-pulse/10 px-1 py-px font-mono text-[8px] text-pulse"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end">
                      <span
                        className="rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold"
                        style={{ color: j.color, background: `${j.color}14` }}
                      >
                        {j.fit}%
                      </span>
                      <span className="mt-0.5 text-[8px] text-faint">fit</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Pipeline */}
            <div className="mt-4 grid grid-cols-4 gap-2">
              {[
                ["Applied", 2, "#3b82f6"],
                ["Screening", 3, "#2563eb"],
                ["Interview", 1, "#f59e0b"],
                ["Offer", 1, "#16a34a"],
              ].map(([label, n, color]) => (
                <div key={label as string} className="rounded-lg border border-line bg-card px-2 py-2 text-center">
                  <div className="font-display text-sm font-bold" style={{ color: color as string }}>
                    {n as number}
                  </div>
                  <div className="mt-0.5 truncate text-[8px] uppercase tracking-widest text-faint">
                    {label as string}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Floating badge — score jump */}
      <div className="animate-float absolute -right-3 -top-6 flex items-center gap-2 rounded-xl border border-line bg-card px-3 py-2 shadow-[0_16px_40px_rgba(16,24,40,0.14)] sm:-right-8">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-pulse to-north text-white">
          <ArrowUpRight className="h-4 w-4" />
        </span>
        <div>
          <p className="text-[11px] font-semibold text-ink">ATS 62 → 86</p>
          <p className="flex items-center gap-1 text-[10px] text-faint">
            <CheckCircle2 className="h-3 w-3 text-[#16a34a]" /> score improved
          </p>
        </div>
      </div>

      {/* Floating badge — interview */}
      <div className="animate-float-slow absolute -bottom-6 -left-3 flex items-center gap-2.5 rounded-xl border border-line bg-card px-3 py-2.5 shadow-[0_16px_40px_rgba(16,24,40,0.14)] sm:-left-8">
        <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-north/10 text-north">
          <CalendarCheck className="h-4.5 w-4.5" />
        </span>
        <div>
          <p className="text-[11px] font-semibold text-ink">Interview booked</p>
          <p className="text-[10px] text-faint">Nimbus Cloud · Thu 2:30 PM</p>
        </div>
      </div>

      {/* Floating skill chip */}
      <div className="animate-float-slower absolute -right-2 top-1/3 hidden items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 shadow-[0_12px_32px_rgba(16,24,40,0.12)] lg:flex">
        <Sparkles className="h-3.5 w-3.5 text-pulse" />
        <span className="text-[10px] font-medium text-ink">Resume tailored for role</span>
      </div>

      {/* Floating match chip */}
      <div className="animate-float-slower absolute -left-4 top-[62%] hidden items-center gap-2 rounded-xl border border-line bg-card px-3 py-2 shadow-[0_12px_32px_rgba(16,24,40,0.12)] lg:flex">
        <Target className="h-4 w-4 text-pulse" />
        <div>
          <p className="text-[11px] font-semibold text-ink">94% match</p>
          <p className="text-[10px] text-faint">8 skills covered</p>
        </div>
      </div>
    </div>
  );
}
