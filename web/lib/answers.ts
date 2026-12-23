import type { ParsedResume } from "@core/resume/parser";
import { displaySkill } from "@core/resume/parser";
import type { JobFit, JobPosting } from "@core/jobs/fit";
import type { UserProfile } from "./user-store";

export interface Answer {
  id: string;
  question: string;
  answer: string;
  /** Short facts (email, phone…) render compactly; long ones get a text box. */
  long?: boolean;
  /** Shown when the answer still needs the user's input. */
  missing?: boolean;
}

/**
 * Pre-written answers to the questions application forms ask most often,
 * built from the profile, the resume and the job. Everything is editable; the
 * user reviews before pasting.
 */
export function buildAnswers(
  profile: UserProfile,
  email: string,
  parsed: ParsedResume | null,
  job: JobPosting,
  fit?: JobFit,
): Answer[] {
  const a = profile.apply;
  const company = job.company || "your company";
  const role = job.title || "this role";
  // The resume name is what recruiters will see; the profile name may be a login handle.
  const name = parsed?.name || profile.name || "";
  const years = a.yearsExperience || (parsed?.yearsExperience ? String(Math.floor(parsed.yearsExperience)) : "");
  const matched = (fit?.matchedSkills ?? parsed?.skills ?? []).slice(0, 5).map(displaySkill);
  const missing = (fit?.missingSkills ?? []).slice(0, 2).map(displaySkill);
  const location = profile.location || parsed?.location || "";
  const domain = guessDomain(job.description);

  const out: Answer[] = [
    { id: "name", question: "Full name", answer: name, missing: !name },
    { id: "email", question: "Email", answer: email },
    { id: "phone", question: "Phone", answer: a.phone || parsed?.phone || "", missing: !(a.phone || parsed?.phone) },
    { id: "location", question: "Current location", answer: location, missing: !location },
    { id: "linkedin", question: "LinkedIn profile", answer: a.linkedin, missing: !a.linkedin },
    ...(a.github ? [{ id: "github", question: "GitHub", answer: a.github }] : []),
    ...(a.portfolio ? [{ id: "portfolio", question: "Portfolio / website", answer: a.portfolio }] : []),
    { id: "years", question: "Total years of experience", answer: years, missing: !years },
    {
      id: "notice",
      question: "Notice period / earliest start date",
      answer: a.noticePeriod,
      missing: !a.noticePeriod,
    },
    { id: "current-ctc", question: "Current salary (CTC)", answer: a.currentSalary, missing: !a.currentSalary },
    {
      id: "expected-ctc",
      question: "Expected salary",
      answer: a.expectedSalary || "Open to discussing a fair offer for the scope of the role.",
    },
    {
      id: "auth",
      question: "Are you authorized to work in this location? Do you need sponsorship?",
      answer: a.workAuthorization,
      missing: !a.workAuthorization,
    },
    {
      id: "relocate",
      question: "Are you willing to relocate?",
      answer:
        a.relocate === "yes"
          ? "Yes, I'm open to relocating for the right role."
          : a.relocate === "no"
            ? `I'd prefer to stay in ${location || "my current city"} or work remotely.`
            : "Open to it, depending on the role and timing.",
    },
    {
      id: "why-company",
      long: true,
      question: `Why do you want to work at ${company}?`,
      answer:
        `${company}'s work${domain ? ` in ${domain}` : ""} is the kind of problem I want to spend my next years on. ` +
        `The ${role} role lines up with what I do best${matched.length ? ` (${matched.slice(0, 3).join(", ")})` : ""}, ` +
        `and I'm looking for a team where I can own outcomes end to end and grow with the product. ` +
        `I'd bring hands-on experience shipping production work and a habit of measuring impact.`,
    },
    {
      id: "why-you",
      long: true,
      question: "Why are you a good fit for this role? / Tell us about yourself",
      answer:
        `${profile.headline || `I'm a ${profile.targetRole || "software professional"}`}${years ? ` with ${years}+ years of experience` : ""}. ` +
        (matched.length ? `I work day to day with ${matched.join(", ")}, which maps directly to this role's requirements. ` : "") +
        (parsed?.bullets[0] ? `Recently: ${stripBullet(parsed.bullets[0])} ` : "") +
        `I care about shipping reliable work, communicating clearly, and moving the metrics that matter.`,
    },
    ...matched.slice(0, 3).map((skill) => ({
      id: `skill-${skill}`,
      question: `Do you have experience with ${skill}?`,
      answer: `Yes. I've used ${skill} in production${years ? ` as part of my ${years}+ years of experience` : ""}. ${evidenceFor(skill, parsed)}`.trim(),
    })),
    ...missing.map((skill) => ({
      id: `gap-${skill}`,
      question: `Do you have experience with ${skill}?`,
      answer: `Not yet in production. I've worked with closely related tools${matched[0] ? ` such as ${matched[0]}` : ""} and pick up new stacks quickly. I'd be ready to contribute with ${skill} within my first weeks.`,
      long: true,
    })),
    {
      id: "cover-note",
      long: true,
      question: "Anything else you'd like us to know? (short note)",
      answer: `I'm excited about the ${role} opening at ${company}. My resume highlights ${
        matched.length ? matched.slice(0, 3).join(", ") : "the skills in your posting"
      }, and I'd welcome a conversation about how I can help the team.`,
    },
  ];
  return out;
}

function stripBullet(b: string): string {
  const t = b.replace(/^\s*[-•*·>▪◦›●■✓➢►]+\s*/, "").trim();
  return /[.!?]$/.test(t) ? t : `${t}.`;
}

function evidenceFor(skill: string, parsed: ParsedResume | null): string {
  if (!parsed) return "";
  const re = new RegExp(skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const hit = parsed.bullets.find((b) => re.test(b));
  return hit ? `For example: ${stripBullet(hit)}` : "";
}

const DOMAINS: Array<[RegExp, string]> = [
  [/payments?|fintech|banking|lending|credit/i, "financial technology"],
  [/e-?commerce|marketplace|retail|shopping/i, "commerce"],
  [/health|medical|patient|clinical/i, "healthcare"],
  [/developer tools|devtools|developer platform|sdk|api platform/i, "developer tools"],
  [/security|identity|threat/i, "security"],
  [/\bAI\b|machine learning|\bLLM|artificial intelligence/i, "AI"],
  [/education|learning platform|edtech|students/i, "education"],
  [/logistics|delivery|supply chain/i, "logistics"],
  [/gaming|games/i, "gaming"],
  [/data platform|analytics|observability/i, "data and analytics"],
  [/cloud|infrastructure|kubernetes/i, "cloud infrastructure"],
];

function guessDomain(description: string): string {
  return DOMAINS.find(([re]) => re.test(description))?.[1] ?? "";
}
