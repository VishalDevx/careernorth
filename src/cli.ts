import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { homedir } from "node:os";
import { parseResume } from "./resume/parser.js";
import { scoreResume } from "./ats/scorer.js";
import { analyzeJobFit } from "./jobs/fit.js";
import { tailorResume } from "./tailor/tailor.js";
import type { TailoredResume } from "./tailor/tailor.js";
import { printAtsReport, printJobFit, printTailored } from "./report.js";
import { API_SOURCES, LINK_PLATFORMS, searchJobs, type ApiSource } from "./jobs/sources.js";

const HELP = `
CareerNorth — your north star for the job hunt.

Usage:
  careernorth resume analyze <resume.txt>          ATS score of your resume (no job)
  careernorth ats <resume.txt> <jd.txt>            ATS score against a specific job
  careernorth match <resume.txt> <jd.txt>          Job fit: score, gaps, verdict
  careernorth tailor <resume.txt> <jd.txt>         Tailored resume + pitch + cover letter
                     [--title "Role"] [--company "Co"]
  careernorth jobs search <query>                  Search job boards (full descriptions saved)
                     [--platform remotive,remoteok,himalayas,jobicy,arbeitnow,linkedin]
                     [--location "India"]
                     Boards without an API (naukri, indeed, glassdoor, wellfound, …)
                     print a ready-made search link instead.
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
        await runJobSearch(query, flagValue(rest.slice(2), "--platform"), flagValue(rest.slice(2), "--location"));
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
  5. Find roles:                   careernorth jobs search "senior backend engineer" --location Remote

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

async function runJobSearch(query: string, platform?: string, location?: string): Promise<void> {
  const sources = platform
    ? platform.split(",").filter((p): p is ApiSource => (API_SOURCES as readonly string[]).includes(p))
    : [];
  if (platform && sources.length === 0 && LINK_PLATFORMS[platform]) {
    console.log(`${LINK_PLATFORMS[platform].label} has no public API. Open this search, then save a job description to a file:`);
    console.log(LINK_PLATFORMS[platform].url(query, location ?? ""));
    return;
  }

  console.log(`Searching ${sources.length ? sources.join(", ") : "all boards"} for: ${query}${location ? ` in ${location}` : ""}`);
  const { jobs, sources: report } = await searchJobs(query, { sources, location });
  for (const s of report) {
    console.log(`  ${s.ok ? "✓" : "✗"} ${s.source.padEnd(10)} ${s.ok ? `${s.count} matches` : s.error ?? "failed"}`);
  }

  if (jobs.length === 0) {
    console.log("\nNo matching roles. Try a broader query, or one of these boards:");
    for (const [, p] of Object.entries(LINK_PLATFORMS)) console.log(`  ${p.label.padEnd(18)} ${p.url(query, location ?? "")}`);
    return;
  }

  console.log(`\nTop ${Math.min(15, jobs.length)} of ${jobs.length}:\n`);
  jobs.slice(0, 15).forEach((j, i) => {
    console.log(`${i + 1}. ${j.title}${j.company ? ` — ${j.company}` : ""}`);
    console.log(`   ${[j.location, j.salary, j.source].filter(Boolean).join(" · ")}`);
    console.log(`   ${j.url}\n`);
  });

  const dir = join(homedir(), ".careernorth");
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `search-${Date.now()}.json`);
  writeFileSync(file, JSON.stringify(jobs, null, 2), "utf-8");
  console.log(`Saved ${jobs.length} jobs (with full descriptions) to ${file}`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
