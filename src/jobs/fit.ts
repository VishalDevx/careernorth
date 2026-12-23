import type { ParsedResume } from "../resume/parser.js";
import { recognizeSkills } from "../resume/parser.js";
import { checkGates, type CandidateConstraints, type Gate } from "./gates.js";

export type { CandidateConstraints, Gate } from "./gates.js";

export interface JobPosting {
  /** Title of the role. */
  title?: string;
  /** Company name, if known. */
  company?: string;
  /** URL the posting was found at. */
  url?: string;
  /** Full job description text. */
  description: string;
}

export interface JobFit {
  score: number;
  /** Grade A/B/C/D */
  grade: string;
  matchedSkills: string[];
  missingSkills: string[];
  /** Keywords in the JD the resume doesn't cover at all. */
  keyGaps: string[];
  /** Seniority keywords in the JD (junior/senior/lead etc). */
  seniority: string[];
  /** Concise human reasoning. */
  reasoning: string[];
  /** Whether to apply: recommended / possible / not recommended. */
  verdict: "recommended" | "possible" | "not-recommended";
  /** Deal-breakers found in the posting (citizenship, sponsorship, language…). */
  gates: Gate[];
  /** True when a gate rules the candidate out; the score is then moot. */
  blocked: boolean;
}

const SENIORITY_WORDS = ["junior", "mid", "senior", "staff", "principal", "lead", "head", "architect", "intern", "fresher", "entry-level", "manager"];

/**
 * Score how well a resume fits a single job description. Pass `candidate` to
 * also check the posting's deal-breakers against the user's situation.
 */
export function analyzeJobFit(resume: ParsedResume, job: JobPosting, candidate?: CandidateConstraints): JobFit {
  const resumeSkills = new Set(resume.skills.length > 0 ? resume.skills : recognizeSkills(resume.text));
  const jd = job.description.toLowerCase();
  const jdSkills = recognizeSkills(job.description);

  const matched = jdSkills.filter((s) => resumeSkills.has(s));
  const missing = jdSkills.filter((s) => !resumeSkills.has(s));

  const seniority = SENIORITY_WORDS.filter((w) => new RegExp(`\\b${w}\\b`).test(jd));

  // Coverage of required skills.
  const uniqueJd = new Set(jdSkills);
  // No recognizable skills (e.g. a non-tech posting) is neutral, not a zero.
  const coverage = uniqueJd.size === 0 ? 0.5 : matched.length / uniqueJd.size;

  // Experience depth signal from resume.
  const years = experienceVsJob(resume.yearsExperience, jd);
  const hasEducation = resume.sections.some((s) => s.kind === "education");
  const educationMatch = jobRequiresDegree(jd) ? hasEducation : true;

  let score = Math.round(coverage * 70);
  score += Math.min(15, Math.round(Math.min(1, years.relative ?? 1) * 15));
  if (educationMatch) score += 5;
  if (coverage >= 0.6) score += 10; // bonus for strong overlap
  score = Math.max(0, Math.min(100, score));

  const grade = score >= 80 ? "A" : score >= 65 ? "B" : score >= 45 ? "C" : "D";

  const reasoning: string[] = [];
  if (uniqueJd.size > 0) {
    reasoning.push(`Covers ${matched.length}/${uniqueJd.size} skills in the job description (${Math.round(coverage * 100)}%).`);
  } else {
    reasoning.push("No structured skills found in the job description to compare.");
  }
  if (years.relative !== null) {
    const relative = years.relative;
    reasoning.push(`Resume experience ${relative >= 1.2 ? "exceeds" : relative >= 0.8 ? "roughly matches" : "falls short of"} the job's ${years.expected}+ year expectation.`);
  }
  if (!educationMatch) reasoning.push("Job requires a degree and no education section was found.");
  if (missing.length > 0) reasoning.push(`Key gaps: ${missing.slice(0, 6).join(", ")}${missing.length > 6 ? "…" : ""}.`);

  const gates = checkGates(job.description, candidate);
  const blocked = gates.some((g) => g.verdict === "fail");
  if (blocked) reasoning.unshift(gates.find((g) => g.verdict === "fail")!.reason);
  else if (gates.length > 0) reasoning.push(`Check before applying: ${gates.map((g) => g.reason).join(" ")}`);

  const verdict = blocked ? "not-recommended" : score >= 65 ? "recommended" : score >= 45 ? "possible" : "not-recommended";

  return {
    score,
    grade,
    matchedSkills: matched,
    missingSkills: missing,
    keyGaps: missing.slice(0, 5),
    seniority,
    reasoning,
    verdict,
    gates,
    blocked,
  };
}

function jobRequiresDegree(jd: string): boolean {
  return /\b(bachelor'?s|master'?s|b\.?s\.?|m\.?s\.?|b\.?tech|m\.?tech|degree)\b/.test(jd);
}

function experienceVsJob(resumeYears: number, jd: string): { expected: number; relative: number | null } {
  let expected = 0;
  const jdMatch = jd.match(/(\d{1,2})\s*\+?\s*(?:-\s*\d{1,2}\s*)?(?:years?|yrs?)(?:\s+of)?(?:\s+\w+){0,3}\s+(?:experience|work)/);
  if (jdMatch) expected = Number(jdMatch[1]);
  if (expected === 0) return { expected, relative: null };
  if (resumeYears <= 0) return { expected, relative: null };
  return { expected, relative: resumeYears / expected };
}
