import type { ParsedResume } from "../resume/parser.js";
import { parseResume } from "../resume/parser.js";
import type { AtsReport } from "../ats/scorer.js";
import { scoreResume } from "../ats/scorer.js";
import type { JobPosting } from "../jobs/fit.js";
import { tailorResume, type TailoredResume } from "../tailor/tailor.js";
import { complete, llmConfigured } from "./llm.js";

export interface RewriteInput {
  resumeText: string;
  jobTitle?: string;
  company?: string;
  jd: string;
  round: number;
  /** ATS improvements from the previous scoring round (empty on round 0). */
  instructions: string[];
}

export type RewriteFn = (input: RewriteInput) => Promise<string>;

export interface PrepareOptions {
  /** Minimum ATS score required to apply. Default 80. */
  minAts: number;
  /** Max LLM rewrite rounds when the target isn't hit. Default 3. */
  maxRounds: number;
  /** Inject a rewrite function (defaults to the configured LLM). */
  rewrite?: RewriteFn;
}

export interface PreparedApplication {
  job: JobPosting;
  /** Tailored resume text ready to apply with. */
  resumeText: string;
  atsScore: number;
  report: AtsReport;
  coverLetter: string;
  pitch: string;
  /** True when atsScore >= minAts and the application may proceed. */
  ready: boolean;
  notes: string[];
}

const REWRITE_SYSTEM =
  "You are a professional resume writer optimizing resumes for ATS (Applicant Tracking Systems). " +
  "You rewrite the candidate's resume so it best matches a given job description. " +
  "STRICT RULES:\n" +
  "- NEVER fabricate facts: never invent employers, titles, dates, degrees, or credentials not in the original.\n" +
  "- Keep the contact header (name, email, phone, location, links) exactly as provided.\n" +
  "- Keep these section headings exactly: SUMMARY, EXPERIENCE, EDUCATION, SKILLS. Add other sections only if they exist in the original.\n" +
  "- Weave the job description's required skills into bullets and the SKILLS list, but only ones the candidate plausibly has.\n" +
  "- Every experience bullet must start with a strong action verb and include a measurable outcome (%, users, requests, latency, revenue) when the original supports it.\n" +
  "- Target 250-600 words, plain text, single column, no tables, no markdown, no bullet glyphs (use commas to separate skills).\n" +
  "- Output ONLY the resume text — no commentary, no code fences.";

function buildRewritePrompt(input: RewriteInput): string {
  const parts: string[] = [];
  parts.push(`ORIGINAL RESUME:\n${input.resumeText}`);
  parts.push(
    `JOB: ${input.jobTitle ?? "Untitled role"}${input.company ? ` at ${input.company}` : ""}`,
  );
  parts.push(`JOB DESCRIPTION:\n${input.jd}`);
  if (input.instructions.length > 0) {
    parts.push(
      "The previous draft scored below target on these ATS checks. Fix each one:\n" +
        input.instructions.map((s) => `- ${s}`).join("\n"),
    );
  }
  return parts.join("\n\n");
}

async function llmRewrite(input: RewriteInput): Promise<string> {
  return complete(REWRITE_SYSTEM, buildRewritePrompt(input), { maxTokens: 2200 });
}

/** Deterministic tailoring used when no LLM key is configured or rewrite fails. */
export function deterministicResumeText(
  resume: ParsedResume,
  t: TailoredResume,
): string {
  const lines: string[] = [];
  if (resume.name) lines.push(resume.name);
  if (resume.email) lines.push(resume.email);
  if (resume.phone) lines.push(resume.phone);
  if (resume.location) lines.push(resume.location);
  if (resume.links.length) lines.push(resume.links.join(" · "));
  lines.push("", "SUMMARY", t.summaryDraft);
  const exp = resume.sections.find((s) => s.kind === "experience");
  if (exp) lines.push("", "EXPERIENCE", exp.text);
  const edu = resume.sections.find((s) => s.kind === "education");
  if (edu) lines.push("", "EDUCATION", edu.text);
  lines.push("", "SKILLS");
  const rest = resume.skills.filter((s) => !t.highlightSkills.includes(s));
  lines.push([...t.highlightSkills, ...rest].join(", "));
  return lines.join("\n");
}

function stripCodeFences(text: string): string {
  return text.replace(/^```[a-z]*\n?/i, "").replace(/\n?```\s*$/g, "").trim();
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Guarantee every contact field appears in the rewritten resume (contact = 10 ATS pts). */
function ensureContactHeader(text: string, resume: ParsedResume): string {
  const missing: string[] = [];
  if (resume.name && !new RegExp(escapeRegExp(resume.name), "i").test(text)) missing.push(resume.name);
  if (resume.email && !text.includes(resume.email)) missing.push(resume.email);
  if (resume.phone && !text.includes(resume.phone)) missing.push(resume.phone);
  if (resume.location && !text.includes(resume.location)) missing.push(resume.location);
  for (const link of resume.links) if (!text.includes(link)) missing.push(link);
  if (missing.length === 0) return text;
  return missing.join("\n") + "\n\n" + text.trimStart();
}

/**
 * Tailor a resume to a single job and gate it on an ATS score.
 * The tailored resume is rewritten with the LLM (when configured), re-scored,
 * and refined for up to `maxRounds` times using ATS feedback until it reaches
 * the minimum score. `ready === false` means it should be skipped.
 */
export async function prepareApplication(
  resume: ParsedResume,
  job: JobPosting,
  options: Partial<PrepareOptions> = {},
): Promise<PreparedApplication> {
  const minAts = options.minAts ?? 80;
  const maxRounds = options.maxRounds ?? 3;
  const rewrite = options.rewrite ?? llmRewrite;
  const useLlm = Boolean(options.rewrite) || llmConfigured();

  const notes: string[] = [];
  const baseTailor = tailorResume(resume, job);
  const jd = job.description ?? "";

  let currentText = deterministicResumeText(resume, baseTailor);
  let report = scoreResume(parseResume(currentText), jd);
  let score = report.total;

  if (useLlm) {
    for (let round = 0; round < maxRounds; round++) {
      try {
        const draft = await rewrite({
          resumeText: currentText,
          jobTitle: job.title,
          company: job.company,
          jd,
          round,
          instructions: round === 0 ? [] : report.improvements,
        });
        currentText = ensureContactHeader(stripCodeFences(draft), resume);
        report = scoreResume(parseResume(currentText), jd);
        score = report.total;
        if (score >= minAts) {
          notes.push(`Tailored resume scored ${score}/100 in round ${round + 1}.`);
          break;
        }
        notes.push(`Round ${round + 1}: ATS ${score}/100 — refining with ATS feedback.`);
      } catch (err) {
        notes.push(
          err instanceof Error ? `LLM rewrite failed: ${err.message}` : "LLM rewrite failed; using deterministic draft.",
        );
        break;
      }
    }
  } else {
    notes.push("No LLM key configured — used deterministic tailoring (run may skip weak matches).");
  }

  const ready = score >= minAts;
  if (!ready) notes.push(`ATS ${score}/100 is below the ${minAts} threshold — skipped.`);

  return {
    job,
    resumeText: currentText,
    atsScore: score,
    report,
    coverLetter: baseTailor.coverLetter,
    pitch: baseTailor.pitch,
    ready,
    notes,
  };
}
