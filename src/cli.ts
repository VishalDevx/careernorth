import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { parseResume } from "./resume/parser.js";
import { scoreResume } from "./ats/scorer.js";
import { analyzeJobFit } from "./jobs/fit.js";
import { tailorResume } from "./tailor/tailor.js";
import type { TailoredResume } from "./tailor/tailor.js";
import { printAtsReport, printJobFit, printTailored } from "./report.js";

const HELP = `
CareerNorth — your north star for the job hunt.

Usage:
  careernorth resume analyze <resume.txt>          ATS score of your resume (no job)
  careernorth ats <resume.txt> <jd.txt>            ATS score against a specific job
  careernorth match <resume.txt> <jd.txt>          Job fit: score, gaps, verdict
  careernorth tailor <resume.txt> <jd.txt>         Tailored resume + pitch + cover letter
                     [--title "Role"] [--company "Co"]
  careernorth jobs search <query>                  Browse platforms for matching roles
                     [--platform linkedin|naukri|indeed|glassdoor|cutshort|wellfound|instahyre|ycombinator|remoteok|flexjobs|hired|google]
  careernorth init                                 Explain setup
  careernorth --help                               This help

Resumes and job descriptions should be text. For PDFs: pdftotext resume.pdf resume.txt
`;

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const [cmd, ...rest] = argv;

  if (!cmd || cmd === "--help" || cmd === "-h" || cmd === "help") {
    console.log(HELP);
    return;
  }

  switch (cmd) {
    case "init":
      printInit();
      return;
    case "resume": {
      if (rest[0] === "analyze") {
        const file = rest[1];
        if (!file) return fail("resume analyze <file> — provide a resume text file.");
        const resume = parseResume(readFileSync(file, "utf-8"));
        printAtsReport(scoreResume(resume));
        return;
      }
      return fail("resume <analyze|ats|match|tailor> — see careernorth --help");
    }
    case "ats": {
      const [r, j] = rest;
      if (!r || !j) return fail("ats <resume.txt> <jd.txt>");
      const resume = parseResume(readFileSync(r, "utf-8"));
      const jd = readFileSync(j, "utf-8");
      printAtsReport(scoreResume(resume, jd));
      console.log("");
      printJobFit(analyzeJobFit(resume, { description: jd }));
      return;
    }
    case "match": {
      const [r, j] = rest;
      if (!r || !j) return fail("match <resume.txt> <jd.txt>");
      const resume = parseResume(readFileSync(r, "utf-8"));
      printJobFit(analyzeJobFit(resume, { description: readFileSync(j, "utf-8") }));
      return;
    }
    case "tailor": {
      const [r, j, ...flags] = rest;
      if (!r || !j) return fail("tailor <resume.txt> <jd.txt>");
      const resume = parseResume(readFileSync(r, "utf-8"));
      const jd = readFileSync(j, "utf-8");
      const title = flagValue(flags, "--title");
      const company = flagValue(flags, "--company");
      const t = tailorResume(resume, { title, company, description: jd });
      printTailored(t);
      if (!title || !company) {
        console.log("\nTip: pass --title and --company to name the role in the pitch and letter.");
      }
      const out = saveTailored(t, resume.name);
      console.log(`\nSaved drafts to ${out}`);
      return;
    }
    case "jobs": {
      if (rest[0] === "search") {
        const query = rest[1];
        if (!query) return fail("jobs search <query>");
        await runJobSearch(query, flagValue(rest.slice(2), "--platform"));
        return;
      }
      return fail("jobs search <query> — browse platforms for roles");
    }
    default:
      return fail(`Unknown command: ${cmd}\n${HELP}`);
  }
}

function flagValue(args: string[], name: string): string | undefined {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function printInit(): void {
  console.log(`
CareerNorth setup:
  1. Convert your resume to text:  pdftotext resume.pdf resume.txt
  2. Score it:                     careernorth resume analyze resume.txt
  3. Paste a job description into a file (jd.txt) and compare:
                                   careernorth ats resume.txt jd.txt
  4. Tailored drafts:              careernorth tailor resume.txt jd.txt --title "Senior Backend Engineer" --company "Acme"
  5. Browse roles:                 careernorth jobs search "senior backend engineer remote"

Outputs are saved to ~/.careernorth/ (tailored drafts, search results).
`);
}

function saveTailored(t: TailoredResume, name?: string): string {
  const dir = join(homedir(), ".careernorth");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `tailored-${Date.now()}.md`);
  const content = [
    "# Tailored application",
    "",
    "## Summary draft",
    t.summaryDraft,
    "",
    "## Highlight skills",
    t.highlightSkills.join(", "),
    "",
    "## Bullet guidance",
    ...t.bulletGuidance.map((b) => `- ${b}`),
    "",
    "## Structure notes",
    ...t.structureNotes.map((s) => `- ${s}`),
    "",
    "## Recruiter pitch",
    t.pitch,
    "",
    "## Cover letter",
    "",
    t.coverLetter,
  ].join("\n");
  writeFileSync(file, content, "utf-8");
  return file;
}

async function runJobSearch(query: string, platform?: string): Promise<void> {
  const { chromium } = await import("playwright");
  const url = platformUrl(platform ?? "google", query);
  const dir = join(homedir(), ".careernorth");
  mkdirSync(dir, { recursive: true });

  console.log(`Searching ${platform ?? "google"} for: ${query}`);
  console.log(url);

  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45_000 });
    await page.waitForTimeout(4000);

    const results = await page.evaluate(() => {
      const out: Array<{ title: string; link: string; snippet: string }> = [];
      const seen = new Set<string>();
      const anchors = Array.from(document.querySelectorAll("a"));
      for (const a of anchors) {
        const title = (a.innerText || "").replace(/\s+/g, " ").trim();
        const href = (a.getAttribute("href") || "").trim();
        if (!title || title.length < 12) continue;
        if (!/^https?:\/\//.test(href)) continue;
        if (seen.has(title)) continue;
        seen.add(title);
        const snippet = (a.parentElement?.parentElement?.parentElement?.innerText || "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 300);
        out.push({ title, link: href, snippet });
      }
      return out.slice(0, 15);
    });

    if (results.length === 0) {
      console.log("\nNo listings extracted — the platform likely requires a login or shows dynamic content.");
      console.log("Tip: run with --platform google for broader results, then save a JD into a file and run careernorth match.");
    } else {
      console.log(`\nTop ${results.length} results:\n`);
      results.forEach((r, i) => {
        console.log(`${i + 1}. ${r.title}`);
        console.log(`   ${r.link}`);
        if (r.snippet) console.log(`   ${r.snippet}`);
        console.log("");
      });
    }

    const file = join(dir, `search-${platform ?? "google"}-${Date.now()}.json`);
    writeFileSync(file, JSON.stringify(results, null, 2), "utf-8");
    console.log(`Saved results to ${file}`);
  } finally {
    await browser.close().catch(() => {});
  }
}

function platformUrl(platform: string, query: string): string {
  const q = encodeURIComponent(query);
  switch (platform) {
    case "linkedin":
      return `https://www.linkedin.com/jobs/search?keywords=${q}`;
    case "naukri":
      return `https://www.naukri.com/${q.replace(/\s+/g, "-")}-jobs`;
    case "indeed":
      return `https://in.indeed.com/jobs?q=${q}`;
    case "glassdoor":
      return `https://www.glassdoor.com/Job/jobs.htm?sc.keyword=${q}`;
    case "cutshort":
      return `https://cutshort.io/jobs?q=${q}`;
    case "wellfound":
      return `https://wellfound.com/role/jobs?q=${q}`;
    case "instahyre":
      return `https://www.instahyre.com/search-jobs/?keywords=${q}`;
    case "ycombinator":
      return `https://www.workatastartup.com/jobs?query=${q}`;
    case "remoteok":
      return `https://remoteok.com/?search=${q}`;
    case "flexjobs":
      return `https://www.flexjobs.com/search?search=${q}`;
    case "hired":
      return `https://hired.com/search?q=${q}`;
    default:
      return `https://www.google.com/search?q=${q}+job+site:linkedin.com+OR+site:naukri.com+OR+site:indeed.com+OR+site:glassdoor.com+OR+site:cutshort.io+OR+site:wellfound.com+OR+site:instahyre.com+OR+site:workatastartup.com+OR+site:remoteok.com+OR+site:flexjobs.com+OR+site:hired.com`;
  }
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
