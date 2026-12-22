import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, Minus } from "lucide-react";
import { auth } from "@/auth";
import Navbar from "@/components/Navbar";
import HeroDropzone from "@/components/HeroDropzone";
import Reveal from "@/components/Reveal";
import Logo from "@/components/Logo";
import Contours from "@/components/Contours";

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
    <div className="overflow-hidden rounded-xl border border-line2 bg-card shadow-[var(--shadow-pop)]">
      <div className="flex h-8 items-center gap-1.5 border-b border-line bg-bg2/70 px-3">
        <span className="h-2.5 w-2.5 rounded-full bg-line2" />
        <span className="h-2.5 w-2.5 rounded-full bg-line2" />
        <span className="h-2.5 w-2.5 rounded-full bg-line2" />
        <span className="mx-auto rounded bg-card px-10 py-0.5 text-[10.5px] text-faint">careernorth.app</span>
      </div>
      <Image src={src} alt={alt} width={1440} height={900} priority={priority} className="block h-auto w-full" />
    </div>
  );
}

export default async function LandingPage() {
  const session = await auth();
  const signedIn = Boolean(session?.user);

  return (
    <main className="overflow-x-clip">
      <Navbar signedIn={signedIn} />

      {/* Hero */}
      <section className="relative isolate">
        <div className="chart-grid pointer-events-none absolute inset-0 -z-10 [mask-image:linear-gradient(to_bottom,black_40%,transparent)]" />
        <Contours className="pointer-events-none absolute -right-40 top-[-60px] -z-10 hidden w-[760px] text-ink lg:block" />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-14 lg:grid-cols-[1.15fr_0.85fr] lg:pt-24">
          <div>
            <p className="eyebrow flex items-center gap-2">
              <span className="inline-block h-2 w-2 bg-sun" />
              Free · open source · built in India
            </p>
            <h1 className="mt-6 font-display text-[clamp(44px,6.4vw,80px)] font-bold leading-[0.95] tracking-[-0.05em] text-ink">
              The job hunt,
              <br />
              on{" "}
              <span className="relative inline-block">
                autopilot.
                <svg className="absolute -bottom-2 left-0 h-3 w-full" viewBox="0 0 200 12" preserveAspectRatio="none" aria-hidden>
                  <path d="M2 8 C40 2, 70 11, 110 6 S170 3, 198 7" stroke="#ff5a1f" strokeWidth="4" fill="none" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="mt-8 max-w-lg text-[17px] leading-relaxed text-slate2">
              CareerNorth writes your resume from your GitHub, LinkedIn and old CV, finds matching roles across job boards and 40+
              company career pages, and prepares every application. You check it and press Submit.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={signedIn ? "/app" : "/login"} className="btn-primary px-5 py-3 text-[15px]">
                {signedIn ? "Open your dashboard" : "Start for free"} <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#how" className="btn-ghost px-5 py-3 text-[15px]">
                See how it works
              </a>
            </div>
            <dl className="mt-12 grid max-w-lg grid-cols-3 border-y border-ink/80">
              {[
                ["40+", "career pages"],
                ["7", "job boards"],
                ["1", "click to fill a form"],
              ].map(([v, l], i) => (
                <div key={l} className={`py-4 ${i ? "border-l border-line2 pl-4" : ""}`}>
                  <dt className="font-mono text-[26px] font-medium leading-none tracking-[-0.03em] text-ink">{v}</dt>
                  <dd className="mt-2 font-mono text-[10.5px] uppercase tracking-[0.08em] text-faint">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div id="drop" className="relative">
            <HeroDropzone />
            <ul className="mt-5 space-y-2 px-1 text-[13.5px] text-slate2">
              {["ATS score with a list of specific fixes", "Roles ranked by how well you fit", "A tailored kit for each application"].map((t) => (
                <li key={t} className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-pulse" /> {t}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Product shot */}
      <section className="mx-auto max-w-6xl px-6">
        <Reveal>
          <Screenshot src="/screens/overview.png" alt="CareerNorth dashboard overview" priority />
        </Reveal>
      </section>

      {/* Companies */}
      <section id="companies" className="mx-auto max-w-6xl scroll-mt-20 px-6 py-20">
        <div className="grid gap-8 md:grid-cols-[220px_1fr]">
          <p className="text-sm leading-relaxed text-slate2">
            Live openings from the career pages of these companies, plus {BOARDS.length} job boards.
          </p>
          <div>
            <ul className="flex flex-wrap gap-x-7 gap-y-3">
              {COMPANIES.map((c) => (
                <li key={c} className="text-[17px] font-semibold tracking-[-0.01em] text-ink/55">
                  {c}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-[12.5px] text-faint">Job boards: {BOARDS.join(" · ")}</p>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-16 border-t border-line bg-card">
        <div className="mx-auto max-w-6xl px-6 py-20">
          <div className="max-w-2xl">
            <p className="eyebrow">01 · How it works</p>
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
            <p className="eyebrow">02 · Straight answers</p>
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
          <div className="relative flex flex-col items-start justify-between gap-8 overflow-hidden rounded-xl bg-north px-8 py-14 text-white md:flex-row md:items-center md:px-12">
            <Contours className="pointer-events-none absolute -right-24 -top-48 w-[560px] text-white/60" rings={10} accentRing={3} />
            <div>
              <h2 className="relative font-display text-[clamp(30px,4vw,46px)] leading-[1.05]">Point your job search north.</h2>
              <p className="relative mt-3 text-[15px] text-white/65">Connect your GitHub and see your first matches in about a minute.</p>
            </div>
            <Link
              href={signedIn ? "/app" : "/login"}
              className="btn-primary relative shrink-0 px-5 py-3"
            >
              {signedIn ? "Open your dashboard" : "Start for free"} <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-8 text-[13px] text-faint">
          <Logo size={24} />
          <p>Resume scoring, job search and application tracking.</p>
          <p>© {new Date().getFullYear()} CareerNorth</p>
        </div>
      </footer>
    </main>
  );
}
