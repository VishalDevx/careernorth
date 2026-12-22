import type { ParsedResume } from "@core/resume/parser";
import type { analyzeJobFit } from "@core/jobs/fit";

export interface PrepItem {
  question: string;
  tip?: string;
}

export interface PrepPlan {
  role: string;
  company: string;
  technical: PrepItem[];
  behavioral: PrepItem[];
  roleFit: PrepItem[];
  talkingPoints: string[];
  askThem: string[];
  focusAreas: string[];
}

const BEHAVIORAL_PROMPTS: Array<[string, string]> = [
  [
    "Tell me about a time you had to ship something under a tight deadline.",
    "Use STAR: situation, task, action, result. End with a number.",
  ],
  [
    "Describe a conflict with a teammate or stakeholder and how you resolved it.",
    "Focus on what you did, not blame. Show you can keep projects moving.",
  ],
  [
    "What's a project you're proud of, and what was your specific contribution?",
    "Pick something from your resume and quantify your part of it.",
  ],
  [
    "Tell me about a time you failed or a project that didn't work out.",
    "Show ownership and what you changed afterward. Growth beats perfection.",
  ],
  [
    "How do you handle unclear requirements or an ambiguous problem?",
    "Walk through how you break ambiguity into experiments and decisions.",
  ],
];

export function generatePrep(
  parsed: ParsedResume,
  job: { title?: string; company?: string; description: string },
  fit: ReturnType<typeof analyzeJobFit>,
): PrepPlan {
  const role = job.title ?? "this role";
  const company = job.company ?? "their team";

  const technical: PrepItem[] = [];
  for (const skill of fit.matchedSkills.slice(0, 6)) {
    technical.push({
      question: `Walk me through a real project where you used ${skill}. What did you build, and what broke?`,
      tip: "Bridge from what the project was to why the skill mattered for the outcome.",
    });
  }
  for (const skill of fit.keyGaps.slice(0, 4)) {
    technical.push({
      question: `The role mentions ${skill}. Do you have hands-on experience with it? If not, how would you ramp up?`,
      tip: "It's fine to be honest. Pair the 'not yet' with adjacent experience and a plan.",
    });
  }
  if (technical.length === 0) {
    technical.push({
      question: "Walk me through the technologies you're strongest in and why.",
      tip: "Anchor to outcomes: scale, latency, users, reliability.",
    });
  }

  const behavioral: PrepItem[] = BEHAVIORAL_PROMPTS.map(([question, tip]) => ({
    question,
    tip,
  }));

  const roleFit: PrepItem[] = [
    {
      question: `Why are you interested in the ${role} role at ${company}?`,
      tip: "Tie their problems to your specific experience: name a thing they do and how you'd help.",
    },
    {
      question: `What do you know about ${company}?`,
      tip: "Check their careers page and recent product/engineering blog posts before the call.",
    },
    {
      question: "Where do you want to be in two years, and how does this role fit?",
      tip: "Show momentum: what skills you want to deepen and how that helps them.",
    },
  ];
  if (fit.seniority.length > 0) {
    roleFit.push({
      question: `The posting mentions "${fit.seniority.join(", ")}" level expectations. How does your experience match that?`,
      tip: "Give a concrete example of operating at that level.",
    });
  }
  if (fit.missingSkills.length > 0) {
    roleFit.push({
      question: `The resume doesn't surface ${fit.missingSkills.slice(0, 3).join(", ")}. How relevant is that gap to this role for you?`,
      tip: "Own it early and pivot to transferable strengths.",
    });
  }

  const talkingPoints = [
    ...fit.matchedSkills.slice(0, 5).map((s) => `Deep, proven experience with ${s}`),
    ...fit.reasoning.slice(0, 2),
    `A clear fit for the ${role}, with a ${fit.score}/100 match score`,
  ];
  if (parsed.name) talkingPoints.push(`Backed by a resume that already mirrors this job's keywords`);

  const askThem = [
    "What does success look like in the first 90 days for this role?",
    "What's the biggest challenge the team is facing right now?",
    "How does the team make decisions and ship?",
    "What are you looking to grow in the next 6-12 months?",
  ];

  const focusAreas = [
    ...(fit.seniority.length ? [`Seniority signals: ${fit.seniority.join(", ")}`] : []),
    ...(fit.keyGaps.length ? [`Closing the gap on: ${fit.keyGaps.slice(0, 3).join(", ")}`] : []),
    ...(fit.reasoning.length ? [fit.reasoning[0]] : []),
  ];

  return {
    role,
    company,
    technical,
    behavioral,
    roleFit,
    talkingPoints,
    askThem,
    focusAreas,
  };
}
