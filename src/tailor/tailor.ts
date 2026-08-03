import type { ParsedResume } from "../resume/parser.js";
import { analyzeJobFit } from "../jobs/fit.js";

export interface TailoredResume {
  /** A rewritten professional summary tuned to the role. */
  summaryDraft: string;
  /** Skills to surface first in the Skills section. */
  highlightSkills: string[];
  /** Bullets to keep/expand and how to reword them. */
  bulletGuidance: string[];
  /** Specific sections to reorder or trim. */
  structureNotes: string[];
  /** Short recruiter pitch (DM / intro). */
  pitch: string;
  /** Full cover letter draft. */
  coverLetter: string;
}

/**
 * Generate a role-tailored resume draft and pitch from a resume + job posting.
 * Deterministic; callers may hand the drafts to an LLM for final polish.
 */
export function tailorResume(
  resume: ParsedResume,
  job: { title?: string; company?: string; description: string },
): TailoredResume {
  const fit = analyzeJobFit(resume, job);
  const role = job.title ?? "this role";
  const company = job.company ?? "your team";
  const expYears = experienceYears(resume);

  const highlightSkills = fit.matchedSkills.length > 0
    ? fit.matchedSkills
    : fit.missingSkills.slice(0, 3);

  const summarySkills = highlightSkills.slice(0, 4).join(", ");
  const expPhrase = expYears > 0 ? `with ${expYears}+ years of hands-on experience` : "";
  const roleLabel = /(engineer|developer|designer|manager|lead|architect|scientist|analyst)$/i.test(role)
    ? role
    : `${role} developer`;
  const summaryDraft =
    `${roleLabel} ${expPhrase} focused on ${summarySkills || "pragmatic engineering"}. ` +
    `Proven at shipping production software, moving metrics, and turning ambiguous requirements into working systems. ` +
    `Looking to bring that momentum to ${company}.`;

  const bulletGuidance = fit.matchedSkills.length > 0
    ? [
        `Lead with bullets that name: ${fit.matchedSkills.slice(0, 4).join(", ")} — these are exactly what ${company} is screening for.`,
        "Reword bullets to start with an action verb and end with a measured outcome (%, time saved, users, scale).",
        "Add one bullet mirroring the job's top requirement if you have even partial experience.",
      ]
    : [
        "Add explicit evidence for each skill the posting lists — the resume currently doesn't surface them.",
        "Reword bullets to start with an action verb and end with a measured outcome.",
      ];

  const structureNotes: string[] = [];
  if (!resume.sections.some((s) => s.title === "Summary")) {
    structureNotes.push(`Add a 3-line Summary at the top containing: ${summarySkills || "your core stack"} and ${expYears > 0 ? `${expYears}+ years` : "relevant experience"}.`);
  }
  if (resume.sections.some((s) => s.title === "Skills")) {
    structureNotes.push(`Reorder the Skills section so ${highlightSkills.slice(0, 6).join(", ")} come first.`);
  }
  if (resume.bullets.filter((b) => !/\d/.test(b)).length > resume.bullets.length / 2) {
    structureNotes.push("Most bullets lack numbers — add at least one metric per bullet where possible.");
  }
  if (resume.wordCount > 900) {
    structureNotes.push("Trim to ~1 page; keep only what maps to this role's requirements.");
  }
  if (structureNotes.length === 0) {
    structureNotes.push("Structure already looks close — surface the matched keywords above the fold.");
  }

  const skillLine = highlightSkills.slice(0, 6).join(", ");
  const pitch =
    `Hi ${company} team — I applied for the ${role} role. My background: ${summarySkills || "production software engineering"}${expYears > 0 ? ` over ${expYears}+ years` : ""}. ` +
    `I focus on ${skillLine || "shipping reliable, pragmatic software"}, and my resume maps directly to what you're hiring for. Happy to walk through how I'd approach your biggest problems day one.`;

  const coverLetter =
    `Dear ${company} hiring team,\n\n` +
    `I'm writing about the ${role} position. I've worked with ${summarySkills || "the technologies in your posting"} and enjoy the part most job descriptions skip: shipping and owning results, not just pushing code.\n\n` +
    `${expYears > 0 ? `Over the last ${expYears} years, ` : ""}I've built and operated systems end to end — from design and implementation to deployment, monitoring, and iteration with real users. ${fit.matchedSkills.length > 0 ? `My resume calls out the exact skills you listed (${fit.matchedSkills.slice(0, 5).join(", ")}${fit.matchedSkills.length > 5 ? "…" : ""}) so you can verify the fit quickly.` : "I've highlighted how my experience maps to your requirements."}\n\n` +
    `I'd love to talk about how I can help ${company} hit its goals.\n\n` +
    `Best,\n${resume.name ?? "Your Name"}`;

  return {
    summaryDraft,
    highlightSkills,
    bulletGuidance,
    structureNotes,
    pitch,
    coverLetter,
  };
}

function experienceYears(resume: ParsedResume): number {
  const expText = resume.sections.find((s) => s.title === "Experience")?.text ?? "";
  const years = new Set<number>();
  for (const m of expText.matchAll(/(\d{1,2})\s*\+?\s*years?/gi)) years.add(Number(m[1]));
  for (const m of expText.matchAll(/(\d{4})\s*[-–—]\s*(\d{4})/g)) {
    years.add(Math.max(0, Number(m[2]) - Number(m[1])));
  }
  return years.size > 0 ? Math.max(...years) : 0;
}
