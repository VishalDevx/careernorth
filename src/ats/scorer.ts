import type { ParsedResume } from "../resume/parser.js";
import { recognizeSkills } from "../resume/parser.js";

export interface AtsScoreBreakdown {
  contact: { earned: number; max: number; notes: string[] };
  sections: { earned: number; max: number; notes: string[] };
  keywords: { earned: number; max: number; notes: string[] };
  actionVerbs: { earned: number; max: number; notes: string[] };
  quantification: { earned: number; max: number; notes: string[] };
  bullets: { earned: number; max: number; notes: string[] };
  length: { earned: number; max: number; notes: string[] };
  formatting: { earned: number; max: number; notes: string[] };
}

export interface AtsReport {
  total: number;
  max: number;
  breakdown: AtsScoreBreakdown;
  matchedSkills: string[];
  missingSkills: string[];
  improvements: string[];
}

const ACTION_VERBS = new Set([
  "built", "developed", "designed", "architected", "led", "owned", "launched", "shipped",
  "delivered", "created", "implemented", "deployed", "improved", "reduced", "increased",
  "optimized", "optimised", "automated", "scaled", "migrated", "refactored", "streamlined",
  "accelerated", "mentored", "trained", "managed", "drove", "achieved", "grew", "cut",
  "saved", "spearheaded", "championed", "drove", "pioneered", "engineered", "orchestrated",
  "revamped", "modernized", "modernised", "integrated", "collaborated", "resolved",
]);

const CONTACT_CHECKERS: Array<[string, (r: ParsedResume) => boolean]> = [
  ["email address", (r) => Boolean(r.email)],
  ["phone number", (r) => Boolean(r.phone)],
  ["location", (r) => Boolean(r.location)],
  ["profile link (GitHub/LinkedIn/portfolio)", (r) => r.links.length > 0],
];

/**
 * Score a resume against ATS best practices. When a jobDescription is provided
 * the keyword component is scored against it; otherwise skills are matched
 * against a generic software-engineering keyword set.
 */
export function scoreResume(
  resume: ParsedResume,
  jobDescription?: string,
): AtsReport {
  const improvements: string[] = [];

  // --- Contact (10) ---
  const contactNotes: string[] = [];
  let contactEarned = 0;
  for (const [label, ok] of CONTACT_CHECKERS) {
    if (ok(resume)) contactEarned += 2.5;
    else contactNotes.push(`Missing ${label}.`);
  }

  // --- Sections (10) ---
  // Categories must add up to 100: contact 10, sections 10, keywords 30, five others 10 each.
  const sectionNotes: string[] = [];
  let sectionEarned = 0;
  const present = new Set(resume.sections.map((s) => s.kind));
  const SECTION_KIND_CHECKS: Array<[string, string]> = [
    ["summary", "Summary / Objective"],
    ["experience", "Experience / Work history"],
    ["education", "Education"],
    ["skills", "Skills / Technologies"],
  ];
  SECTION_KIND_CHECKS.forEach(([kind, display]) => {
    if (present.has(kind)) sectionEarned += 2.5;
    else sectionNotes.push(`Missing "${display}" section.`);
  });

  // --- Keywords (30) ---
  const resumeSkills = new Set(resume.skills.length > 0 ? resume.skills : recognizeSkills(resume.text));
  const keywordNotes: string[] = [];
  let keywordEarned = 0;
  let matchedSkills: string[] = [];
  let missingSkills: string[] = [];

  if (jobDescription && jobDescription.trim().length > 0) {
    const jdSkills = recognizeSkills(jobDescription);
    matchedSkills = jdSkills.filter((s) => resumeSkills.has(s));
    missingSkills = jdSkills.filter((s) => !resumeSkills.has(s));
    const unique = new Set(jdSkills);
    keywordEarned = unique.size === 0 ? 30 : Math.round((matchedSkills.length / unique.size) * 30);
    keywordNotes.push(
      unique.size === 0
        ? "No skills recognized in the job description."
        : `Matched ${matchedSkills.length} of ${unique.size} job-required skills (${Math.round((matchedSkills.length / unique.size) * 100)}%).`,
    );
    if (missingSkills.length > 0) {
      keywordNotes.push(`Not mentioned: ${missingSkills.slice(0, 8).join(", ")}${missingSkills.length > 8 ? "…" : ""}.`);
    }
  } else {
    const generic = recognizeSkills(resume.text);
    matchedSkills = generic;
    keywordEarned = generic.length > 4 ? 30 : generic.length >= 2 ? 20 : 10;
    keywordNotes.push(`Found ${generic.length} recognizable tech skills.`);
    if (generic.length < 5) keywordNotes.push("Add a dedicated Skills section with 8+ technologies.");
  }

  // --- Action verbs (10) ---
  const verbNotes: string[] = [];
  const verbsUsed = new Set<string>();
  for (const b of resume.bullets) {
    const stripped = b.replace(/^\s*[-•*·>▪◦›\d.)]+\s+/, "");
    const first = stripped.split(/\s+/)[0]?.toLowerCase().replace(/[^a-z]/g, "");
    if (first && ACTION_VERBS.has(first)) verbsUsed.add(first);
  }
  const verbEarned = Math.min(10, verbsUsed.size * 2);
  verbNotes.push(`${verbsUsed.size} distinct action verbs found${verbsUsed.size > 0 ? ` (${Array.from(verbsUsed).slice(0, 5).join(", ")})` : ""}.`);
  if (verbsUsed.size < 4) verbNotes.push("Start most bullets with strong action verbs (built, led, shipped, optimized…).");

  // --- Quantification (10) ---
  const quantNotes: string[] = [];
  const quantified = resume.bullets.filter((b) => /\d/.test(b)).length;
  const ratio = resume.bullets.length > 0 ? quantified / resume.bullets.length : 0;
  const quantEarned = Math.round(Math.min(10, ratio * 10));
  quantNotes.push(`${quantified}/${resume.bullets.length} experience bullets contain numbers (impact data).`);
  if (ratio < 0.4) quantNotes.push("Quantify achievements: % improvements, seconds, revenue, users, scale.");

  // --- Bullets (10) ---
  const bulletNotes: string[] = [];
  let bulletEarned = 0;
  if (resume.bullets.length >= 5) bulletEarned = 10;
  else if (resume.bullets.length >= 3) bulletEarned = 6;
  else if (resume.bullets.length > 0) bulletEarned = 3;
  bulletNotes.push(`${resume.bullets.length} experience bullet points.`);
  if (resume.bullets.length < 5) bulletNotes.push("Use scannable bullet points (3-6 per role), not paragraphs.");

  // --- Length (10) ---
  const lengthNotes: string[] = [];
  let lengthEarned = 10;
  if (resume.wordCount < 150) {
    lengthEarned = 3;
    lengthNotes.push(`Only ${resume.wordCount} words — too thin to rank.`);
  } else if (resume.wordCount < 250) {
    lengthEarned = 6;
    lengthNotes.push(`${resume.wordCount} words — a bit short.`);
  } else if (resume.wordCount > 1000) {
    lengthEarned = 5;
    lengthNotes.push(`${resume.wordCount} words — consider trimming to 1-2 pages.`);
  } else {
    lengthNotes.push(`${resume.wordCount} words — good length.`);
  }

  // --- Formatting (10) ---
  const formattingNotes: string[] = [];
  let formattingEarned = 10;
  const tableLike = /(\|[-: ]+\|)|(\t{2,})/.test(resume.text);
  const hasImages = /!\[.*\]\(/.test(resume.text) || /\b(image|screenshot|photo)\b/i.test(resume.text);
  if (tableLike) {
    formattingEarned -= 5;
    formattingNotes.push("Avoid tables/columns — ATS may mangle them.");
  }
  if (hasImages) {
    formattingEarned -= 3;
    formattingNotes.push("Avoid images; some ATS can't read them.");
  }
  if (formattingNotes.length === 0) formattingNotes.push("Single-column, plain formatting — ATS-friendly.");

  if (contactNotes.length > 0) improvements.push(...contactNotes);
  if (sectionNotes.length > 0) improvements.push(...sectionNotes);
  if (missingSkills.length > 0) improvements.push(`Add missing job skills to your resume: ${missingSkills.slice(0, 8).join(", ")}.`);
  if (verbNotes.some((n) => n.startsWith("Start most"))) improvements.push(verbNotes.find((n) => n.startsWith("Start most"))!);
  if (quantNotes.some((n) => n.startsWith("Quantify"))) improvements.push(quantNotes.find((n) => n.startsWith("Quantify"))!);
  if (bulletNotes.some((n) => n.startsWith("Use scannable"))) improvements.push(bulletNotes.find((n) => n.startsWith("Use scannable"))!);
  if (lengthNotes.some((n) => /too thin|a bit short|consider trimming/.test(n))) improvements.push(lengthNotes.find((n) => /too thin|a bit short|consider trimming/.test(n))!);
  if (formattingNotes.some((n) => n.startsWith("Avoid"))) improvements.push(formattingNotes.find((n) => n.startsWith("Avoid"))!);

  const breakdown: AtsScoreBreakdown = {
    contact: { earned: contactEarned, max: 10, notes: contactNotes },
    sections: { earned: sectionEarned, max: 10, notes: sectionNotes },
    keywords: { earned: keywordEarned, max: 30, notes: keywordNotes },
    actionVerbs: { earned: verbEarned, max: 10, notes: verbNotes },
    quantification: { earned: quantEarned, max: 10, notes: quantNotes },
    bullets: { earned: bulletEarned, max: 10, notes: bulletNotes },
    length: { earned: lengthEarned, max: 10, notes: lengthNotes },
    formatting: { earned: formattingEarned, max: 10, notes: formattingNotes },
  };

  const total = Math.round(
    contactEarned + sectionEarned + keywordEarned + verbEarned + quantEarned + bulletEarned + lengthEarned + formattingEarned,
  );

  return {
    total,
    max: 100,
    breakdown,
    matchedSkills: Array.from(matchedSkills),
    missingSkills: Array.from(missingSkills),
    improvements: Array.from(new Set(improvements)),
  };
}

export function atsGrade(score: number): string {
  if (score >= 85) return "Excellent";
  if (score >= 70) return "Good";
  if (score >= 50) return "Fair";
  return "Weak";
}
