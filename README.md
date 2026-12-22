# CareerNorth

Your north star for the job hunt: ATS resume scoring, job-fit analysis, job search across real job boards, and tailored application kits. **Two frontends, one engine:**

- **Web app**: drag-and-drop UI with ATS score, job search, fit ranking, a guided apply pipeline and an application tracker
- **CLI**: the same engine from the terminal

### Hands-off mode

- **Build my resume**: give your GitHub username, an old resume and/or your LinkedIn PDF (Profile → Resources → Save to PDF). CareerNorth writes one ATS-friendly master resume from them (top repos become your PROJECTS section) and fills in your profile. Nothing is invented.
- **Autopilot**: every few hours while the dashboard is open, it searches every board for your target role, ranks the results against your resume, writes a tailored resume and cover letter for the best fits (AI when a key is set) and lines them up in your tracker, ready to submit.
- **One-click autofill**: drag the *CareerNorth Autofill* button from Profile to your bookmarks bar. On any application form (Naukri, Wellfound, Indeed, LinkedIn Easy Apply, Greenhouse, Lever, Ashby, Workday) one click fills the empty fields with your details and that job's cover letter. You sign in to those sites yourself; CareerNorth never stores passwords and never presses Submit.

### Apply without leaving the app

1. **Find**: one search covers job boards (Remotive, RemoteOK, Himalayas, Jobicy, Arbeitnow, LinkedIn beta) **and the career pages of ~40 companies** (Greenhouse, Lever and Ashby boards: Stripe, GitLab, Groww, Zeta, OpenAI, Notion…). Location-aware ("India" matches Bengaluru, Pune, Gurugram…).
2. **Read**: click any job title for the full description with the skills you have (green) and your gaps (amber) highlighted.
3. **Prepare**: the apply kit gives you a tailored resume and cover letter (editable, downloadable as clean, ATS-readable PDFs) plus **pre-written answers to the usual form questions**: contact details, notice period, salary, work authorization, relocation, "why this company", skill questions.
4. **Apply**: jobs marked **direct apply** go to the employer's own form, so no job-board account is needed. Paste your answers, attach the PDF, then confirm with **Mark as applied** and the job moves into your tracker.

Fill in **Profile → Application details** once (phone, links, notice period, salary, work authorization) and every application is pre-filled. CareerNorth doesn't submit forms for you: employer sites and LinkedIn/Naukri/Indeed don't allow automated submissions, and you should review what goes out under your name.

```
src/            shared engine (parser, ATS scorer, fit, tailoring, job-board search) + CLI
test/           engine tests (vitest)
web/            Next.js 15 app (Auth.js, Prisma/Postgres optional)
```

## Web app: quick start

```bash
npm install            # root: shared engine deps
cd web
npm install
cp .env.example .env              # optional, everything works without it in dev
npm run dev                        # http://localhost:3000
```

That's it. With no configuration you can sign in with the **demo account**, and your data stays in your browser.

Turn on more as you need it (all in `web/.env`):

| Feature | Set | Notes |
|---|---|---|
| Production auth | `AUTH_SECRET` | **Required in production.** `openssl rand -base64 32`. Dev uses a built-in insecure secret. |
| Accounts + sync across devices | `DATABASE_URL` | Any Postgres (Neon, Supabase, RDS). Then `npm run prisma:push`. Enables username/password sign-up, workspace sync and server-side history. |
| Social sign-in | `AUTH_GOOGLE_*`, `AUTH_GITHUB_*`, `AUTH_LINKEDIN_*` | Buttons only appear for providers you configure. |
| GitHub import | `GITHUB_TOKEN` (optional) | Raises the GitHub API limit for **Build my resume** from 60 to 5,000 requests/hour. |
| AI rewrite | one of `ANTHROPIC_API_KEY` (default model `claude-opus-5-5`, tried first), `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `OPENAI_API_KEY` | Adds an **AI rewrite** button to the apply kit. It rephrases and reorders; it is instructed never to invent experience. |

### What you can do

1. **Upload your resume** (PDF, TXT or MD). PDFs are parsed with their line layout intact, so headings, bullets and dates are detected.
2. **Get an ATS score** with a breakdown and a prioritized fix list.
3. **Find jobs** by searching Remotive, RemoteOK, Himalayas, Jobicy, Arbeitnow and LinkedIn (beta) in one go. Each board returns full descriptions. For boards without a public API (Naukri, Indeed, Glassdoor, Wellfound, Instahyre, Cutshort, YC, Google Jobs) you get a one-click search link; paste any description you like.
4. **Rank by fit**. Every job is scored against your active resume and re-scored when you switch resumes.
5. **Apply kit**: a tailored resume, recruiter pitch and cover letter, all editable, copyable, downloadable, and optionally rewritten by AI. CareerNorth never submits applications for you.
6. **Track** applications (saved → applied → interview → offer), prep for interviews, and hit a daily application goal in the Pipeline tab.

### Deploying (EC2 / any Linux box with PM2)

```bash
curl -O https://raw.githubusercontent.com/VishalDevx/careernorth/main/web/deploy.sh
bash deploy.sh
```

`deploy.sh` clones/pulls, creates `.env` (generating `AUTH_SECRET` if missing), installs, runs `prisma db push` **only if** `DATABASE_URL` is set, builds, and (re)starts PM2. Put it behind nginx/Caddy with HTTPS and set `AUTH_URL=https://your-domain`.

## CLI

```bash
npm install
npm run dev -- --help
```

```bash
# PDF → text (the web app does this for you)
pdftotext resume.pdf resume.txt

careernorth resume analyze resume.txt              # ATS score on its own
careernorth ats resume.txt jd.txt                  # ATS score against a job + fit verdict
careernorth match resume.txt jd.txt                # fit score, gaps, verdict
careernorth tailor resume.txt jd.txt --title "Senior Backend Engineer" --company "Nimbus Cloud"
careernorth jobs search "backend engineer" --location Remote
careernorth jobs search "react developer" --platform himalayas,remotive
careernorth jobs search "react developer" --platform naukri --location Pune   # prints a search link
```

Drafts and search results (with full job descriptions) are saved to `~/.careernorth/`.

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

Skill matching understands aliases (`Postgres` = `PostgreSQL`, `k8s` = `Kubernetes`, `NodeJS` = `Node.js`, …) and ignores everyday words that happen to be tech names ("the **rest** of", "**go** above and beyond", "**solid** experience").

## Job fit verdicts

- **Apply, strong fit** (≥65): resume covers most of the job's skills and experience level
- **Borderline** (45-64): partial overlap; tailor first, or apply only if you can close the gaps quickly
- **Skip, weak fit** (≤44): too many missing skills; spend the effort elsewhere

Experience is computed from your date ranges ("Jan 2020 – Present", "03/2018 - 06/2021"), with overlapping roles merged.

## Development

```bash
npm test               # engine tests
npm run typecheck      # engine types
cd web && npm run typecheck && npm run build
```

## Roadmap

- [ ] .docx resume upload
- [ ] Batch analysis: paste N job descriptions, get a ranked shortlist
- [ ] Weekly resume score tracking (did your score improve?)
- [ ] Activity timeline in the History tab (interviews, offers, rejection reasons)
- [ ] Email reminders for follow-ups on applied jobs
