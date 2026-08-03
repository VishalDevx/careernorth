export type ResumeSection = {
  title: string;
  kind: string;
  /** Raw lines under the section heading. */
  lines: string[];
  /** Concatenated text of the section. */
  text: string;
};

export interface ParsedResume {
  /** Original source text (normalized). */
  text: string;
  name?: string;
  email?: string;
  phone?: string;
  location?: string;
  links: string[];
  sections: ResumeSection[];
  /** Skills found across the whole resume (lowercased, deduped). */
  skills: string[];
  /** Experience bullet lines (from Experience/Work/Employment sections). */
  bullets: string[];
  /** Token counts for scoring. */
  wordCount: number;
  charCount: number;
}

/** Build a heading matcher that tolerates trailing separators like ":", "—", "|". */
function headingRe(terms: string): RegExp {
  return new RegExp(`^(?:${terms})\\s*[:|•–—-]?\\s*$`, "i");
}

const KNOWN_HEADINGS: Array<{ re: RegExp; title: string; kind: string }> = [
  { re: headingRe("summary|professional summary|profile|about me|objective|career objective"), title: "Summary", kind: "summary" },
  { re: headingRe("experience|work experience|professional experience|employment|career history|work history"), title: "Experience", kind: "experience" },
  { re: headingRe("education|academic|academics"), title: "Education", kind: "education" },
  { re: headingRe("skills|technical skills|core skills|key skills|technologies|tech stack|competencies"), title: "Skills", kind: "skills" },
  { re: headingRe("projects|personal projects|side projects"), title: "Projects", kind: "projects" },
  { re: headingRe("certifications?|licenses?|courses?|training"), title: "Certifications", kind: "certifications" },
  { re: headingRe("publications?|papers?|articles?|blog"), title: "Publications", kind: "publications" },
  { re: headingRe("languages?|spoken languages"), title: "Languages", kind: "languages" },
  { re: headingRe("achievements?|awards?|honors?|accomplishments"), title: "Achievements", kind: "achievements" },
  { re: headingRe("volunteering|volunteer work|volunteer"), title: "Volunteering", kind: "volunteering" },
];

/** Headings that indicate the resume text ended (content after is ignored). */
const TERMINAL_HEADINGS = headingRe("references|portfolio|website|links|download|contact me");

const EMAIL_RE = /\b[\w.+-]+@[\w-]+\.[\w.]{2,}\b/;
const PHONE_RE = /\b(\+?\d[\d\s().-]{8,}\d)\b/;
const LINK_RE = /https?:\/\/[\w./~%?&=:#@+-]+|www\.[\w./~%?&=:#@+-]+|(?<![\w@/])(?:github|gitlab|bitbucket|linkedin|leetcode|hackerrank|stackoverflow|dev\.to|medium|portfolio|blog)\.(?:com|io|org|dev|me|in)\/[\w./~%?=&@+-]+/gi;

/**
 * Parse plain-text or markdown resume content into structured sections.
 * PDFs should be converted to text first (e.g. `pdftotext`) and passed here.
 */
export function parseResume(source: string): ParsedResume {
  const text = source.replace(/\r\n/g, "\n").replace(/\u00a0/g, " ").trim();
  const lines = text.split("\n");

  const sections: ResumeSection[] = [];
  let current: ResumeSection | null = null;
  let terminated = false;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    if (terminated) break;

    const heading = KNOWN_HEADINGS.find((h) => h.re.test(line));
    if (heading) {
      if (current) sections.push(current);
      current = { title: heading.title, kind: heading.kind, lines: [], text: "" };
      continue;
    }
    if (TERMINAL_HEADINGS.test(line)) {
      terminated = true;
      if (current) sections.push(current);
      current = null;
      continue;
    }

    // A short, all-caps (or Title Case) line that matches nothing known is
    // likely a custom section heading, e.g. "OPEN SOURCE", "LEADERSHIP".
    if (
      line.length <= 40 &&
      line === line.toUpperCase() &&
      !line.includes(".") &&
      /^[A-Z][A-Z ]+$/.test(line)
    ) {
      if (current) sections.push(current);
      current = { title: line, kind: "other", lines: [], text: "" };
      continue;
    }

    if (current) {
      current.lines.push(line);
      current.text = current.text ? `${current.text}\n${line}` : line;
    }
  }
  if (current) sections.push(current);

  // Never drop the resume: if no section heading was recognized (e.g. a
  // heading embedded inline or an unusual layout), keep everything as a
  // single section so word/skill counts and scoring still work.
  if (sections.length === 0 && text) {
    sections.push({
      title: "Resume",
      kind: "other",
      lines: lines.map((l) => l.trim()).filter(Boolean),
      text,
    });
  }

  const email = EMAIL_RE.exec(text)?.[0];
  const phone = PHONE_RE.exec(text.replace(/[\u0000-\u001f]/g, " "))?.[0];
  const links = Array.from(text.matchAll(LINK_RE), (m) => m[0]);

  const sectionText = sections.map((s) => s.text).join("\n");
  const name = inferName(lines);

  // Recognize skills across the whole resume (not only a "Skills" section),
  // so skills listed in the summary, bullets or inline lines are never missed.
  const skillSection = sections.find((s) => s.kind === "skills");
  const skills = new Set<string>();
  if (skillSection) {
    for (const s of recognizeSkills(skillSection.text)) skills.add(s);
  }
  for (const s of recognizeSkills(text)) skills.add(s);

  const experienceSections = sections.filter((s) => s.kind === "experience");
  const bullets = experienceSections.flatMap((s) => s.lines).filter((l) => isBullet(l));

  const words = text.split(/\s+/).filter(Boolean);

  return {
    text,
    name,
    email,
    phone,
    location: extractLocation(text),
    links,
    sections,
    skills: Array.from(skills).sort(),
    bullets,
    wordCount: words.length,
    charCount: text.length,
  };
}

function inferName(lines: string[]): string | undefined {
  // Heuristic: the first non-empty, non-heading line that is Title Case and
  // has no punctuation or URL and is at most 4 words.
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (/^\d/.test(line)) continue;
    if (EMAIL_RE.test(line) || LINK_RE.test(line)) continue;
    if (KNOWN_HEADINGS.some((h) => h.re.test(line))) continue;
    if (line.length > 40) continue;
    const words = line.split(/\s+/);
    if (words.length > 4) continue;
    if (!/^[A-Z]/.test(line)) continue;
    return line;
  }
  return undefined;
}

function extractLocation(text: string): string | undefined {
  const line = text.split("\n").find((l) => /(^|[,])\s*(in|based in)?\s*([A-Z][a-z]+(?: [A-Z][a-z]+)?),\s*[A-Z]{2}(\s+\d{5})?/.test(l));
  const match = line?.match(/([A-Z][a-z]+(?: [A-Z][a-z]+)?),\s*([A-Z]{2}|[A-Z][a-z]+)/);
  return match ? `${match[1]}, ${match[2]}` : undefined;
}

function isBullet(line: string): boolean {
  return /^(\s*[-•*·—>▪◦›]\s+|^\s*\d+[.)]\s|^\s*[a-z][.)]\s)/.test(line);
}

/** Curated list of skills used to recognize skills not wrapped in a Skills section. */
const SKILL_VOCAB: string[] = [
  "typescript", "javascript", "python", "java", "go", "golang", "rust", "c++", "c#", "c", "ruby", "php",
  "kotlin", "swift", "scala", "elixir", "dart", "sql", "nosql", "html", "css", "sass", "scss", "bash",
  "react", "angular", "vue", "svelte", "next.js", "nextjs", "node", "node.js", "express", "fastify",
  "deno", "bun", "graphql", "rest", "grpc", "apollo", "redux", "zustand", "tailwind", "bootstrap",
  "shadcn", "material-ui", "antd", "webpack", "vite", "rollup", "babel", "eslint", "prettier",
  "docker", "kubernetes", "k8s", "helm", "terraform", "ansible", "puppet", "chef", "cloudformation",
  "aws", "azure", "gcp", "google cloud", "heroku", "vercel", "netlify", "cloudflare", "firebase",
  "postgres", "postgresql", "mysql", "sqlite", "mongo", "mongodb", "redis", "cassandra", "dynamodb",
  "elasticsearch", "kafka", "rabbitmq", "pulsar", "snowflake", "bigquery", "redshift",
  "linux", "unix", "windows", "macos", "nginx", "apache", "caddy", "github", "gitlab", "bitbucket",
  "git", "svn", "jest", "vitest", "mocha", "chai", "cypress", "playwright", "puppeteer", "selenium",
  "testing library", "react testing", "enzyme", "pytest", "junit", "golangci", "esbuild", "turborepo",
  "nx", "lerna", "monorepo", "microservices", "micro-frontend", "soa", "serverless", "lambda",
  "ci/cd", "github actions", "jenkins", "circleci", "travis", "gitlab ci", "argocd", "spinnaker",
  "machine learning", "deep learning", "ai", "llm", "openai", "pytorch", "tensorflow", "keras",
  "scikit-learn", "pandas", "numpy", "jupyter", "nlp", "computer vision", "opencv", "langchain",
  "vector database", "embedding", "fine-tuning", "rag", "data science", "data analysis", "etl",
  "airflow", "spark", "hadoop", "tableau", "power bi", "excel", "looker", "dbt",
  "agile", "scrum", "kanban", "jira", "confluence", "slack", "notion", "figma",
  "design patterns", "solid", "tdd", "clean code", "code review", "pair programming", "mentoring",
  "system design", "distributed systems", "event-driven", "event sourcing", "caching", "cdns",
  "oauth", "jwt", "saml", "sso", "authentication", "authorization", "rbac", "security", "owasp",
  "pci", "gdpr", "soc2", "encryption", "load balancing", "api gateway", "websocket", "webhooks",
  "qemu", "prometheus", "grafana", "datadog", "new relic", "sentry", "opentelemetry", "jaeger",
  "unit testing", "integration testing", "e2e", "functional programming", "oop",
];

/** A curated list of terms ATS systems commonly look for on software resumes. */
export function recognizeSkills(text: string): string[] {
  const lower = ` ${text.toLowerCase()} `;
  const found = new Set<string>();
  for (const skill of SKILL_VOCAB) {
    // Word-ish boundary matching: c/c++/go etc need boundaries that tolerate
    // punctuation like "c++", "c#".
    const escaped = skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(?<![\\w+#.])${escaped}(?![\\w+#.])`, "g");
    if (re.test(lower)) found.add(skill);
  }
  return Array.from(found).sort();
}
