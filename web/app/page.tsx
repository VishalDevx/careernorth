import Link from "next/link";
import { LogoMark } from "@/components/Logo";
import {
  Search,
  Check,
  ArrowRight,
  TerminalSquare,
  Star,
  CloudUpload,
  Gauge,
  Send,
} from "lucide-react";
import { auth } from "@/auth";
import Reveal from "@/components/Reveal";
import Navbar from "@/components/Navbar";
import HeroDropzone from "@/components/HeroDropzone";
import HeroVisual from "@/components/HeroVisual";
import FeatureCard from "@/components/FeatureCard";
import type { FeatureKey } from "@/lib/features";
import { OrbitalRings, Sparkle, CrossDots, ConnectorDots } from "@/components/Deco";

/* ---------- content data ---------- */

const FEATURES: Array<{ key: FeatureKey; title: string; body: string }> = [
  {
    key: "ats",
    title: "ATS score in seconds",
    body: "Drop your resume and get a real 0-100 ATS score — keywords, sections, action verbs, metrics, formatting. Know exactly where you stand before a recruiter does.",
  },
  {
    key: "match",
    title: "Matched to the right jobs",
    body: "CareerNorth reads your tech stack and experience, then searches LinkedIn, Naukri, Indeed, Cutshort, Wellfound and company career pages for roles you genuinely fit.",
  },
  {
    key: "tailor",
    title: "Tailored to every role",
    body: "Every application is rewritten for the specific job — summary, skill order, bullet guidance, recruiter pitch and cover letter that speak the role's language.",
  },
  {
    key: "track",
    title: "Track your way to an offer",
    body: "Move every application through a visual pipeline — applied, interview, offer. Prep per role and build tailored resumes as you go.",
  },
];

const STEPS = [
  {
    n: "01",
    icon: CloudUpload,
    title: "Add your resume",
    body: "Upload a PDF or text resume, or build one from scratch. CareerNorth maps your skills, experience, education and contact details instantly.",
  },
  {
    n: "02",
    icon: Gauge,
    title: "Score your fit",
    body: "Get an ATS score plus a per-job fit analysis. See exactly which skills you cover and which gaps to close.",
  },
  {
    n: "03",
    icon: Search,
    title: "Search the best roles",
    body: "CareerNorth hunts across every platform — job boards and company career pages — and ranks roles by how well your stack matches.",
  },
  {
    n: "04",
    icon: Send,
    title: "Tailor, apply, track",
    body: "Every application gets a tailored resume, pitch and cover letter. Track the pipeline, prep for interviews, and chase the offer.",
  },
];

export default async function LandingPage() {
  const session = await auth();
  const signedIn = Boolean(session?.user);

  return (
    <main className="relative overflow-x-clip">
      {/* Glow blobs */}
      <div className="glow-blob left-[-10%] top-[-5%] h-[420px] w-[420px] bg-pulse/12" />
      <div className="glow-blob right-[-12%] top-[20%] h-[460px] w-[460px] bg-north/12" />
      <div className="glow-blob bottom-[-10%] left-[30%] h-[380px] w-[380px] bg-pulse/8" />

      {/* Nav */}
      <Navbar signedIn={signedIn} />

      {/* Hero */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-16 pt-20">
        <Reveal className="flex flex-col items-center text-center">
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-pulse/25 bg-pulse/5 px-4 py-1.5 text-xs text-pulse">
            <span className="relative flex h-2 w-2">
              <span className="ping-dot absolute inline-flex h-full w-full rounded-full bg-pulse" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-pulse" />
            </span>
            ATS scoring · job matching · tailored applications
          </span>
          <h1 className="max-w-3xl font-display text-[clamp(40px,6vw,68px)] font-bold leading-[1.02] tracking-[-0.035em]">
            Your north star for the{" "}
            <span className="text-gradient">job hunt</span>
          </h1>
          <p className="mt-6 max-w-xl text-base text-slate2 sm:text-lg">
            Drop your resume, and CareerNorth scores it like an ATS, hunts the
            best roles across every platform, and tailors every application to
            get you shortlisted.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#drop"
              className="rounded-lg bg-gradient-to-r from-pulse to-north px-5 py-2.5 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(37,99,235,0.3)] transition-transform hover:-translate-y-0.5"
            >
              Score my resume now
            </a>
            <a
              href="#how"
              className="flex items-center gap-2 rounded-lg border border-line2 bg-card px-5 py-2.5 text-sm text-ink transition-colors hover:border-pulse/40"
            >
              <TerminalSquare className="h-4 w-4 text-pulse" />
              How it works
            </a>
          </div>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-faint">
            {["Free", "Private per-account workspace", "ATS score in 30 seconds"].map((t) => (
              <span key={t} className="flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 text-[#16a34a]" /> {t}
              </span>
            ))}
          </div>
        </Reveal>

        <Reveal delay={150} className="mx-auto mt-10 max-w-2xl">
          <div id="drop" className="relative">
            {/* orbit decoration behind the dropzone */}
            <OrbitalRings className="animate-spin-slow absolute -left-16 -top-14 -z-10 hidden h-48 w-48 opacity-60 md:block" />
            <CrossDots className="absolute -right-6 -top-6 -z-10 h-10 w-10 text-pulse/40" />
            <CrossDots className="absolute -bottom-5 -left-5 -z-10 h-8 w-8 text-north/40" />
            <HeroDropzone />
          </div>
        </Reveal>
      </section>

      {/* Product preview */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-20">
        <Reveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">// the dashboard</p>
            <h2 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">
              One screen for the whole hunt
            </h2>
            <p className="mt-3 text-sm text-slate2 sm:text-base">
              Your ATS score, best-fit roles, tailored drafts and pipeline — all
              wired together so every next step is obvious.
            </p>
          </div>
        </Reveal>

        <Reveal delay={120} className="relative mx-auto mt-12 max-w-4xl">
          {/* orbit decor */}
          <OrbitalRings className="animate-spin-slower absolute -left-24 top-1/2 hidden h-72 w-72 -translate-y-1/2 opacity-40 lg:block" />
          <CrossDots className="absolute -right-10 -top-8 hidden h-12 w-12 text-pulse/30 lg:block" />
          <CrossDots className="absolute -bottom-6 right-24 hidden h-9 w-9 text-pulse/30 lg:block" />
          <HeroVisual />
        </Reveal>

        {/* Stats */}
        <Reveal delay={200} className="mt-16 grid grid-cols-2 gap-6 border-t border-line pt-10 sm:grid-cols-4">
          {[
            ["0-100", "ATS score"],
            ["12+", "platforms searched"],
            ["30s", "to first score"],
            ["100%", "tailored per role"],
          ].map(([v, l]) => (
            <div key={l} className="text-center">
              <div className="font-display text-3xl font-bold tracking-tight">
                <span className="text-gradient">{v}</span>
              </div>
              <div className="mt-1 text-xs uppercase tracking-[0.18em] text-faint">{l}</div>
            </div>
          ))}
        </Reveal>
      </section>

      {/* Features */}
      <section id="features" className="relative z-10 mx-auto max-w-6xl px-6 py-20">
        <Reveal>
          <p className="eyebrow">// features</p>
          <h2 className="mt-3 max-w-xl font-display text-3xl font-bold tracking-tight sm:text-4xl">
            Built to get you shortlisted, not just to apply
          </h2>
        </Reveal>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:gap-8">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 80}>
              <FeatureCard
                feature={{
                  key: f.key,
                  title: f.title,
                  body: f.body,
                }}
                index={i}
              />
            </Reveal>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="relative z-10 mx-auto max-w-6xl px-6 py-20">
        <Reveal>
          <p className="eyebrow">// how it works</p>
          <h2 className="mt-3 max-w-xl font-display text-3xl font-bold tracking-tight sm:text-4xl">
            From resume to ranked applications in four steps
          </h2>
        </Reveal>
        <div className="relative mt-12">
          {/* connector line (desktop) */}
          <ConnectorDots className="animate-dash absolute left-[12%] right-[12%] top-10 hidden md:block" />
          <div className="grid gap-5 md:grid-cols-4">
            {STEPS.map((s, i) => (
              <Reveal key={s.n} delay={i * 100}>
                <div className="group relative flex h-full flex-col rounded-2xl border border-line bg-card/60 p-6 transition-all duration-300 hover:-translate-y-1 hover:border-pulse/30 hover:bg-card hover:shadow-[0_14px_34px_rgba(16,24,40,0.08)]">
                  <div className="relative mb-5 inline-flex">
                    <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-pulse/15 to-north/15 text-pulse ring-1 ring-pulse/15 transition-transform duration-300 group-hover:scale-105">
                      <s.icon className="h-6 w-6" />
                    </span>
                    <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full bg-gradient-to-br from-pulse to-north px-1.5 font-mono text-[10px] font-bold text-white shadow-[0_4px_12px_rgba(37,99,235,0.35)]">
                      {s.n}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold tracking-tight">{s.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate2">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>

        {/* CLI note */}
        <Reveal delay={120}>
          <div className="mt-10 rounded-2xl border border-line bg-card/60 p-6">
            <div className="flex flex-wrap items-center gap-3">
              <TerminalSquare className="h-5 w-5 text-pulse" />
              <p className="text-sm text-slate2">
                Prefer the terminal? CareerNorth ships a full CLI too —
                <code className="mx-1 rounded bg-bg2 px-1.5 py-0.5 font-mono text-xs text-pulse">
                  careernorth resume analyze resume.txt
                </code>
              </p>
              <span className="ml-auto flex items-center gap-1.5 text-xs text-faint">
                <Star className="h-3.5 w-3.5 text-pulse" /> same engine, both frontends
              </span>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Platforms strip */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 py-6 pb-20">
        <Reveal>
          <div className="rounded-2xl border border-line bg-card/50 p-8">
            <div className="flex items-center justify-center gap-2 text-xs text-faint">
              <span className="relative flex h-2 w-2">
                <span className="ping-dot absolute inline-flex h-full w-full rounded-full bg-north" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-north" />
              </span>
              Live search across 12 platforms
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {[
                "LinkedIn",
                "Naukri",
                "Indeed",
                "Glassdoor",
                "Cutshort",
                "Wellfound",
                "Instahyre",
                "Y Combinator",
                "Remote OK",
                "FlexJobs",
                "Hired",
                "Google",
              ].map((p) => (
                <span
                  key={p}
                  className="flex items-center gap-1.5 rounded-full border border-line bg-card px-3 py-1.5 text-xs text-slate2 transition-colors hover:border-pulse/40 hover:text-ink"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-gradient-to-br from-pulse to-north" />
                  {p}
                </span>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* CTA */}
      <section className="relative z-10 mx-auto max-w-6xl px-6 pb-24 pt-10">
        <Reveal>
          <div className="gradient-border relative overflow-hidden rounded-3xl bg-card px-8 py-16 text-center shadow-[var(--shadow-card)]">
            <div className="glow-blob left-[15%] top-[-30%] h-[240px] w-[240px] bg-pulse/20" />
            <div className="glow-blob bottom-[-40%] right-[15%] h-[240px] w-[240px] bg-north/20" />
            <Sparkle className="animate-float absolute left-[12%] top-8 h-6 w-6 text-pulse/40" />
            <Sparkle className="animate-float-slow absolute right-[16%] bottom-10 h-5 w-5 text-pulse/40" />
            <CrossDots className="absolute right-[8%] top-8 h-10 w-10 text-north/25" />
            <h2 className="relative font-display text-3xl font-bold tracking-tight sm:text-4xl">
              Ready to find your <span className="text-gradient">true north</span>?
            </h2>
            <p className="relative mx-auto mt-4 max-w-md text-sm text-slate2">
              Add your resume, score it like an ATS, and build a tailored pipeline toward your next offer.
            </p>
            <div className="relative mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={signedIn ? "/app" : "/login"}
                className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-pulse to-north px-6 py-3 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(37,99,235,0.3)] transition-transform hover:-translate-y-0.5"
              >
                {signedIn ? "Open CareerNorth" : "Get started"} <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#drop"
                className="inline-flex items-center gap-2 rounded-lg border border-line2 bg-card px-6 py-3 text-sm font-medium text-ink transition-colors hover:border-pulse/40"
              >
                <CloudUpload className="h-4 w-4 text-pulse" /> Try the sample resume
              </a>
            </div>
            <div className="relative mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-faint">
              {[
                ["Free", "No card"],
                ["Private", "Your data stays with you"],
                ["30s", "To your first ATS score"],
              ].map(([k, v]) => (
                <span key={k} className="flex items-center gap-1.5">
                  <span className="font-semibold text-ink">{k}</span> · {v}
                </span>
              ))}
            </div>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-xs text-faint">
          <div className="flex items-center gap-2">
            <LogoMark size={24} />
            <span className="font-display font-semibold text-ink">
              Career<span className="text-gradient">North</span>
            </span>
          </div>
          <span>ATS scoring · job matching · tailored applications</span>
          <span>Built by Vishal — a portfolio project</span>
        </div>
      </footer>
    </main>
  );
}
