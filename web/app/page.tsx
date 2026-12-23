import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, Minus } from "lucide-react";
import { auth } from "@/auth";
import Navbar from "@/components/Navbar";
import HeroDropzone from "@/components/HeroDropzone";
import Reveal from "@/components/Reveal";
import Logo from "@/components/Logo";
import Contours from "@/components/Contours";
import Terrain3D from "@/components/Terrain3D";
import { AutopilotRoute, CountUp, Tilt } from "@/components/Motion";

const COMPANIES = [
  "Stripe",
  "GitLab",
  "Groww",
  "Zeta",
  "Paytm",
  "Meesho",
  "CRED",
  "OpenAI",
  "Notion",
  "Databricks",
  "Cloudflare",
  "MongoDB",
  "Figma",
  "Airbnb",
  "Discord",
  "Duolingo",
  "Supabase",
  "Vercel",
];

const BOARDS = ["Remotive", "RemoteOK", "Himalayas", "Jobicy", "Arbeitnow", "LinkedIn"];

const STEPS: Array<{
  n: string;
  title: string;
  body: string;
  points: string[];
  img: string;
  alt: string;
}> = [
  {
    n: "1",
    title: "Know where your resume stands",
    body: "Upload a PDF and get the same kind of read an applicant tracking system does: a score out of 100 and a plain list of what's costing you points.",
    points: ["Missing sections, weak bullets, no numbers", "Skills recognised the way recruiters search for them", "Years of experience worked out from your dates"],
    img: "/screens/score.png",
    alt: "Overview with an ATS score of 75 and a list of quick fixes",
  },
  {
    n: "2",
    title: "Search boards and company career pages at once",
    body: "One search covers remote job boards and the hiring pages of companies like Stripe, Groww and Zeta. Every result is ranked by how well it fits your resume.",
    points: ["Location aware: India finds Bengaluru, Pune and Gurugram", "Direct-apply roles need no job-board account", "Fit score with the skills you have and the ones you're missing"],
    img: "/screens/jobs.png",
    alt: "Jobs screen listing roles from company career pages, ranked by fit",
  },
  {
    n: "3",
    title: "Get everything the application asks for",
    body: "Open a job and the apply kit is ready: a resume tailored to the posting, a cover letter, and answers to the questions forms always ask.",
    points: ["Resume and cover letter as clean PDFs", "Notice period, salary, work authorisation, filled in once", "\"Why this company?\" written from the job post"],
    img: "/screens/answers.png",
    alt: "Apply kit with pre-written answers to application form questions",
  },
  {
    n: "4",
    title: "Apply, then keep track",
    body: "Submit on the employer's own site and mark it applied. The job moves into your tracker with the exact resume you sent, so follow-ups and interviews don't get lost.",
    points: ["Saved, applied, interview, offer", "Notes per application", "Interview prep built from the job's requirements"],
    img: "/screens/tracker.png",
    alt: "Application tracker with columns for saved, applied, interview and offer",
  },
];

const FAQ = [
  {
    q: "Does CareerNorth apply to jobs for me?",
    a: "It does everything except the final click. Autopilot finds and ranks jobs and writes a tailored resume and cover letter for each one; the autofill button fills the form on Naukri, Wellfound, Indeed or the company's own site. You check it and press Submit. Job sites ban bots that submit for you, and you should see what goes out under your name.",
  },
  {
    q: "Will it make things up on my resume?",
    a: "No. Tailoring reorders and rephrases what's already there and moves the skills a job asks for to the top. The optional AI rewrite is instructed never to add employers, titles, numbers or skills you don't have, and every change is shown to you before you use it.",
  },
  {
    q: "Where is my data stored?",
    a: "In your browser, scoped to your account. If the site is connected to a database, your workspace also syncs to your account so it's there on other devices. Nothing is shared with employers until you send it.",
  },
  {
    q: "What does it cost?",
    a: "Nothing. CareerNorth is a free, open project.",
  },
];

function Screenshot({ src, alt, priority = false }: { src: string; alt: string; priority?: boolean }) {
  return (
    <Tilt>
    <div className="overflow-hidden rounded-xl border border-ink/80 bg-card shadow-[8px_8px_0_0_rgba(17,17,16,0.9)]">
      <div className="flex h-8 items-center gap-1.5 border-b border-line bg-bg2/70 px-3">
        <span className="h-2.5 w-2.5 rounded-full bg-line2" />
        <span className="h-2.5 w-2.5 rounded-full bg-line2" />
        <span className="h-2.5 w-2.5 rounded-full bg-line2" />
        <span className="mx-auto rounded bg-card px-10 py-0.5 text-[10.5px] text-faint">careernorth.app</span>
      </div>
      <Image src={src} alt={alt} width={1440} height={900} priority={priority} className="block h-auto w-full" />
    </div>
    </Tilt>
  );
}

export default async function LandingPage() {
  const session = await auth();
  const signedIn = Boolean(session?.user);
  const cta = signedIn ? "/app" : "/signup";

  return (
    <main className="overflow-x-clip">
      <Navbar signedIn={signedIn} userName={session?.user?.name} />

      {/* Hero */}
      <section className="relative isolate -mt-16 overflow-hidden pt-16">
        <div className="chart-grid pointer-events-none absolute inset-0 -z-20 [mask-image:radial-gradient(ellipse_at_70%_40%,black_30%,transparent_75%)]" />
        <Contours className="pointer-events-none absolute -right-48 top-0 -z-20 hidden w-[820px] text-ink opacity-40 lg:block" />
        <Terrain3D className="pointer-events-none absolute right-[-6%] top-16 -z-10 hidden h-[700px] w-[58%] [mask-image:linear-gradient(to_right,transparent,black_18%)] lg:block" />

        <div className="mx-auto grid min-h-[calc(100svh-4rem)] max-w-6xl items-center gap-12 px-6 pb-16 pt-10 lg:grid-cols-[1.05fr_0.95fr]">
          <div>
            <p className="eyebrow fade-up flex items-center gap-2" style={{ ["--d" as string]: "0ms" }}>
              <span className="relative flex h-2 w-2">
                <span className="ping-dot absolute inline-flex h-full w-full rounded-full bg-sun" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-sun" />
              </span>
              Live · 7 job boards + 40 career pages
            </p>
            <h1 className="mt-6 font-display text-[clamp(48px,7vw,92px)] font-bold leading-[0.92] tracking-[-0.055em] text-ink">
              {["The", "job", "hunt,"].map((w, i) => (
                <span key={w} className="rise mr-[0.22em]" style={{ ["--d" as string]: `${120 + i * 90}ms` }}>
                  {w}
                </span>
              ))}
              <br />
              <span className="rise mr-[0.22em]" style={{ ["--d" as string]: "420ms" }}>
                on
              </span>
              <span className="rise relative" style={{ ["--d" as string]: "510ms" }}>
                autopilot.
                <svg className="absolute -bottom-3 left-0 h-4 w-full overflow-visible" viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden>
                  <path
                    d="M2 9 C40 2, 70 13, 110 7 S170 3, 198 8"
                    pathLength={1}
                    className="draw"
                    style={{ ["--d" as string]: "1100ms" }}
                    stroke="#ff5a1f"
                    strokeWidth="5"
                    fill="none"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>
            <p className="fade-up mt-9 max-w-[520px] text-[17.5px] leading-relaxed text-slate2" style={{ ["--d" as string]: "800ms" }}>
              CareerNorth writes your resume from your GitHub, LinkedIn and old CV, scouts matching roles, and prepares every
              application. You check it and press Submit.
            </p>
            <div className="fade-up mt-9 flex flex-wrap items-center gap-3" style={{ ["--d" as string]: "950ms" }}>
              <Link href={cta} className="btn-primary group px-6 py-3.5 text-[15px]">
                {signedIn ? "Open your dashboard" : "Create your free account"}
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              {signedIn ? (
                <a href="#how" className="btn-ghost px-6 py-3.5 text-[15px]">
                  See how it works
                </a>
              ) : (
                <Link href="/login" className="btn-ghost px-6 py-3.5 text-[15px]">
                  Log in
                </Link>
              )}
            </div>
            <dl className="fade-up mt-12 grid max-w-lg grid-cols-3 border-y border-ink/80" style={{ ["--d" as string]: "1100ms" }}>
              {(
                [
                  [40, "+", "career pages"],
                  [7, "", "job boards"],
                  [1, "", "click to fill a form"],
                ] as const
              ).map(([v, suf, l], i) => (
                <div key={l} className={`py-4 ${i ? "border-l border-line2 pl-4" : ""}`}>
                  <dt className="font-mono text-[28px] font-medium leading-none tracking-[-0.03em] text-ink">
                    <CountUp to={v} suffix={suf} />
                  </dt>
                  <dd className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-faint">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Readouts floating over the 3D terrain */}
          <div className="relative hidden h-[560px] lg:block" aria-hidden>
            <div className="fade-up absolute left-0 top-16 rounded-lg border border-ink/80 bg-card/90 px-3.5 py-2.5 shadow-[4px_4px_0_0_var(--color-ink)] backdrop-blur" style={{ ["--d" as string]: "1700ms" }}>
              <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-faint">Waypoint 02</p>
              <p className="mt-0.5 text-[13px] font-medium text-ink">Roles ranked against your resume</p>
            </div>
            <div className="fade-up absolute bottom-24 right-6 rounded-lg border border-ink/80 bg-ink px-3.5 py-2.5 text-white shadow-[4px_4px_0_0_var(--color-sun)]" style={{ ["--d" as string]: "3300ms" }}>
              <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-sun">Summit</p>
              <p className="mt-0.5 text-[13px] font-medium">You press Submit<span className="blink">_</span></p>
            </div>
          </div>
        </div>
      </section>

      {/* Ticker */}
      <section id="companies" aria-label="Companies" className="scroll-mt-20 border-y border-ink bg-ink py-4 text-white">
        <div className="overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)]">
          <ul className="marquee gap-12 pr-12">
            {[...COMPANIES, ...COMPANIES].map((c, i) => (
              <li key={`${c}-${i}`} className="flex items-center gap-12 whitespace-nowrap font-display text-[22px] font-semibold tracking-[-0.03em] text-white/80">
                {c}
                <span className="h-1.5 w-1.5 rotate-45 bg-sun" aria-hidden />
              </li>
            ))}
          </ul>
        </div>
        <p className="mt-3 text-center font-mono text-[10.5px] uppercase tracking-[0.12em] text-white/45">
          Live openings from these career pages · plus {BOARDS.join(" · ")}
        </p>
      </section>

      {/* Try it */}
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 py-24 lg:grid-cols-[0.9fr_1.1fr]">
        <Reveal>
          <p className="eyebrow">00 · Try it now</p>
          <h2 className="mt-3 font-display text-[clamp(32px,4.4vw,52px)] leading-[1.02]">
            Drop a resume. Get your score in seconds.
          </h2>
          <p className="mt-4 max-w-md text-[15.5px] leading-relaxed text-slate2">
            See exactly what an applicant tracking system sees, with a list of fixes ranked by how many points they&apos;re worth.
          </p>
          <ul className="mt-6 space-y-2.5 text-[14px] text-slate2">
            {["ATS score with a list of specific fixes", "Roles ranked by how well you fit", "A tailored kit for each application"].map((t) => (
              <li key={t} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-pulse" /> {t}
              </li>
            ))}
          </ul>
        </Reveal>
        <Reveal delay={120}>
          <div id="drop">
            <HeroDropzone />
          </div>
        </Reveal>
      </section>

      {/* Product shot */}
      <section className="mx-auto max-w-6xl px-6">
        <Reveal>
          <Screenshot src="/screens/overview.png" alt="CareerNorth dashboard overview with Autopilot" priority />
        </Reveal>
      </section>

      {/* Autopilot */}
      <section id="autopilot" className="scroll-mt-16">
        <div className="mx-auto max-w-6xl px-6 py-28">
          <div className="max-w-2xl">
            <p className="eyebrow">01 · Autopilot</p>
            <h2 className="mt-3 font-display text-[clamp(32px,4.4vw,52px)] leading-[1.02]">
              Five waypoints between you and the interview.
            </h2>
            <p className="mt-4 max-w-xl text-[15.5px] leading-relaxed text-slate2">
              Turn it on once. Every few hours it runs the whole route on its own and lines up applications that are ready to send.
            </p>
          </div>
          <div className="mt-16">
            <AutopilotRoute />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-16 border-t border-line bg-card">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">02 · How it works</p>
            <h2 className="mt-2 font-serif text-[clamp(30px,4vw,44px)] leading-tight">
              From a resume to a sent application, without switching tabs.
            </h2>
          </div>

          <div className="mt-16 space-y-24">
            {STEPS.map((s, i) => (
              <Reveal key={s.n}>
                <div className={`grid items-center gap-10 lg:grid-cols-[0.8fr_1.2fr] ${i % 2 ? "lg:[&>*:first-child]:order-2" : ""}`}>
                  <div>
                    <span className="font-mono text-[13px] font-medium text-pulse">
                      {s.n.padStart(2, "0")} <span className="text-line2">/ 04</span>
                    </span>
                    <h3 className="mt-4 font-display text-[30px] leading-[1.1]">{s.title}</h3>
                    <p className="mt-3 text-[15px] leading-relaxed text-slate2">{s.body}</p>
                    <ul className="mt-5 space-y-2 border-l-2 border-sun pl-4 text-[14px] text-slate2">
                      {s.points.map((p) => (
                        <li key={p}>{p}</li>
                      ))}
                    </ul>
                  </div>
                  <Screenshot src={s.img} alt={s.alt} />
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* What it does and doesn't */}
      <section className="border-t border-line">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-2">
          <div>
            <p className="eyebrow">03 · Straight answers</p>
            <h2 className="mt-2 font-serif text-[clamp(28px,3.6vw,40px)] leading-tight">What CareerNorth does, and what it won&apos;t.</h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate2">
              Tools that promise to blast your resume to hundreds of jobs get you filtered as spam. This one helps you send fewer,
              better applications.
            </p>
          </div>
          <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-2">
            <div className="bg-card p-6">
              <p className="text-sm font-medium text-ink">It does</p>
              <ul className="mt-4 space-y-3 text-[14px] text-slate2">
                {["Build your resume from GitHub and LinkedIn", "Find and rank roles on autopilot", "Tailor the resume for each role", "Fill application forms in one click", "Track every application"].map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-pulse" /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-card p-6">
              <p className="text-sm font-medium text-ink">It won&apos;t</p>
              <ul className="mt-4 space-y-3 text-[14px] text-slate2">
                {["Press Submit behind your back", "Ask for your job-site passwords", "Invent experience or numbers", "Sell or share your data"].map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <Minus className="mt-0.5 h-4 w-4 shrink-0 text-faint" /> {t}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-16 border-t border-line bg-card">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-20 md:grid-cols-[0.7fr_1.3fr]">
          <h2 className="font-serif text-[clamp(28px,3.6vw,40px)] leading-tight">Questions people ask</h2>
          <div className="divide-y divide-line border-y border-line">
            {FAQ.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[15.5px] font-medium text-ink">
                  {f.q}
                  <span className="text-xl font-light text-faint transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-slate2">{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t border-line">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="relative flex min-h-[380px] flex-col items-start justify-center gap-8 overflow-hidden rounded-xl bg-north px-8 py-14 text-white md:px-12">
            <Terrain3D tone="dark" className="pointer-events-none absolute -right-10 top-1/2 hidden h-[440px] w-[560px] -translate-y-1/2 md:block" />
            <div>
              <h2 className="relative font-display text-[clamp(30px,4vw,46px)] leading-[1.05]">Point your job search north.</h2>
              <p className="relative mt-3 text-[15px] text-white/65">Connect your GitHub and see your first matches in about a minute.</p>
            </div>
            <Link href={cta} className="btn-primary group relative shrink-0 px-6 py-3.5 text-[15px]">
              {signedIn ? "Open your dashboard" : "Create your free account"}{" "}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="overflow-hidden border-t border-ink">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-6 py-10 text-[13px] text-slate2">
          <Logo size={26} />
          <nav className="flex flex-wrap gap-6">
            <a href="#how" className="hover:text-ink">How it works</a>
            <a href="#autopilot" className="hover:text-ink">Autopilot</a>
            <a href="#faq" className="hover:text-ink">Questions</a>
            <Link href="/login" className="hover:text-ink">Log in</Link>
            <Link href="/signup" className="hover:text-ink">Sign up</Link>
          </nav>
          <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-faint">© {new Date().getFullYear()} CareerNorth</p>
        </div>
        <p
          aria-hidden
          className="select-none whitespace-nowrap text-center font-display text-[clamp(64px,17vw,250px)] font-extrabold leading-[0.78] tracking-[-0.07em] text-transparent [-webkit-text-stroke:1.5px_var(--color-line2)]"
        >
          careernorth
        </p>
      </footer>
    </main>
  );
}
