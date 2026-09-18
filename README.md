# CareerNorth

Your north star for the job hunt — ATS resume scoring, job-fit analysis, and tailored applications. **Two frontends, one engine:**

- **Web app** — drag-and-drop UI with ATS score, job matching, and a guided apply queue
- **CLI** — the same engine from the terminal

## Web app

```bash
cd web
npm install
npx playwright install chromium   # for job search + auto-apply
npm run dev                       # http://localhost:3000
```

Drag your resume (PDF/TXT/MD) into the landing page or the app, get your ATS score in seconds, paste a job description or search across platforms, tailor per role, then run **Auto Apply** to apply across platforms in one go.

### Auto-apply (the Auto Apply tab)

The dashboard's **Auto Apply** tab runs the whole application pipeline for you:

1. **Discover** — searches the platforms you pick (LinkedIn, Naukri, Indeed, Cutshort, Wellfound, Instahyre, Y Combinator, RemoteOK, FlexJobs, Hired) and pulls each posting's full description.
2. **Tailor per job** — every resume is rewritten to match that specific role. With an LLM key the summary and bullets are genuinely rewritten; without one, deterministic tailoring is used.
3. **ATS gate** — each tailored resume is re-scored. Anything below your minimum (default **80**) is skipped. The rewrite loop keeps refining with ATS feedback until it clears the bar or gives up.
4. **Submit** — in *Automated* mode a Playwright bot opens each posting with your saved login, uploads the tailored resume as a PDF, pastes the cover letter, and steps through the form. In *Review-each* mode it prepares the kit and stops for your approval.

Setup:

```bash
# 1. Add an LLM key to web/.env.local (for real resume rewriting)
#    OPENROUTER_API_KEY="sk-or-…"   (recommended — one key, many models)
#    OPENAI_API_KEY="sk-…"   or   ANTHROPIC_API_KEY="sk-ant-…"
# 2. Connect each platform once: Auto Apply → Connect platforms
#    (a browser window opens; sign in, then the bot reuses that session)
```

Two honest caveats: automated submission is best-effort — platforms change their markup and use CAPTCHAs, so jobs the bot can't finish are marked **Review** for you to complete by hand; and mass automated applying may violate a platform's Terms of Service, so use it responsibly and respect per-account rate limits.

### Applying to jobs (single)

Every scored job shows the next best step:

- **Strong fit (≥65)** → **Apply now** — opens a complete apply kit (tailored resume, recruiter pitch, cover letter) with copy buttons and a downloadable `.md` kit. You review and paste.
- **Weak fit (<65)** → **Redesign resume first** — tailor your resume to the posting, then generate the apply kit from the redesigned version.

Every generated kit is saved to the **History** tab so you can revisit it anytime.

### Database (application history)

History is stored per-account. Out of the box it uses browser `localStorage`; add a Postgres/Supabase connection to sync across devices:

```bash
cd web
# 1. Add your connection string to web/.env.local
#    DATABASE_URL="postgresql://USER:PASSWORD@HOST:5432/careernorth?schema=public"
npm run prisma:push   # creates the tables (schema in web/prisma/schema.prisma)
npm run dev
```

The schema has `User`, `Resume`, `Job`, `Application` (apply kits), and `Activity` (event timeline) tables.

## CLI

```bash
npm install
npx playwright install chromium   # for `jobs search`
npm run dev -- --help
```

## Install

## Quick start

```bash
# 1. Turn your resume into text (PDF → text)
pdftotext resume.pdf resume.txt

# 2. Score your resume standalone (structure, verbs, metrics, formatting)
careernorth resume analyze resume.txt

# 3. Score it against a real job description
careernorth ats resume.txt jd.txt

# 4. Tailored resume + recruiter pitch + cover letter for one role
careernorth tailor resume.txt jd.txt --title "Senior Backend Engineer" --company "Nimbus Cloud"

# 5. Browse roles on a platform (needs Playwright)
careernorth jobs search "senior backend engineer remote" --platform linkedin
```

## Commands

| Command | What it does |
|---------|--------------|
| `resume analyze <resume.txt>` | ATS score of the resume on its own (0-100) |
| `ats <resume.txt> <jd.txt>` | ATS score **against** a specific job + fit verdict |
| `match <resume.txt> <jd.txt>` | Job fit: score, grade, matched/missing skills, apply verdict |
| `tailor <resume.txt> <jd.txt>` | Role-tailored summary, skill order, bullet guidance, recruiter pitch, and a full cover letter |
| `jobs search <query> [--platform ...]` | Browse platforms for matching roles and save results to `~/.careernorth/` |
| `init` | Print the setup walkthrough |

Drafts and search results are saved to `~/.careernorth/`.

## Platforms

Job search covers **12 platforms** (web + CLI):

| Platform | Focus |
|----------|-------|
| LinkedIn Jobs | Largest software-engineering job pool, recruiter outreach |
| Naukri | India's biggest job board |
| Indeed | Massive aggregation across companies |
| Glassdoor | Jobs plus salary and interview insight |
| Cutshort | Startup hiring with skill-based matching |
| Wellfound | Startups, remote, direct founder hiring |
| Instahyre | Indian software engineers, mid-to-senior roles |
| Y Combinator Jobs | High-quality YC startup opportunities |
| Remote OK | Remote engineering roles worldwide |
| FlexJobs | Curated remote & flexible jobs |
| Hired | Tech talent marketplace |
| Google | Aggregated search across all job boards + career pages |

Sites that render client-side or require login may return fewer results — paste the job description instead for the guaranteed path.

## How the ATS score works (out of 100)

| Component | Weight | What it checks |
|-----------|--------|----------------|
| Keywords | 30 | Overlap between your skills and the job description |
| Sections | 15 | Summary, Experience, Education, Skills all present |
| Contact | 10 | Email, phone, location, profile links |
| Action verbs | 10 | Bullets start with strong verbs (built, led, shipped…) |
| Quantification | 10 | Bullets contain numbers/metrics |
| Bullets | 10 | Experience is scannable bullets, not paragraphs |
| Length | 10 | 250-1000 words sweet spot |
| Formatting | 10 | Plain single-column text (no tables/images) |

## Job fit verdicts

- **Apply — strong fit** (≥65): resume covers most of the job's skills and experience level
- **Borderline — consider** (45-64): partial overlap; only apply if you can quickly close the gaps
- **Skip — weak fit** (≤44): too many missing skills; better to spend effort elsewhere

## Notes

- Resumes and job descriptions are plain text. Convert PDFs with `pdftotext` before running.
- `jobs search` results vary by platform — several require login. It's a research aid, not a scraper guarantee. Save a JD into a text file, then run `careernorth ats`/`tailor` for the deep analysis.
- Auto-apply reuses a local Playwright profile at `~/.careernorth/playwright-profile` for platform sessions. Screenshots of each submission are shown in the run log.

## Roadmap

- [x] LLM polish pass (OpenAI/Anthropic) for summary / cover-letter / resume rewrites
- [x] Auto-apply: discover → tailor → ATS≥80 gate → submit across platforms
- [ ] Batch analysis: feed N job descriptions, get a ranked shortlist
- [ ] `jobs apply` per-platform automation via CLI
- [ ] PDF resume parsing built in
- [ ] Weekly resume score tracking (did your score improve?)
- [ ] Activity timeline in the History tab (interviews, offers, rejection reasons)
