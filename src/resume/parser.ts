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
  /** Skills found across the whole resume (canonical, lowercased, deduped). */
  skills: string[];
  /** Experience bullet lines (from Experience/Work/Employment sections). */
  bullets: string[];
  /** Total professional experience in years, from date ranges or "N+ years" claims. */
  yearsExperience: number;
  /** Token counts for scoring. */
  wordCount: number;
  charCount: number;
}

/**
 * Build a heading matcher that tolerates trailing separators like ":", "—", "|"
 * and compound headings such as "Skills & Tools" or "Experience and Internships".
 */
function headingRe(terms: string): RegExp {
  return new RegExp(`^(?:${terms})(?:\\s*(?:&|and|/)\\s*[a-z ]{2,30})?\\s*[:|•–—-]?\\s*$`, "i");
}

const KNOWN_HEADINGS: Array<{ re: RegExp; title: string; kind: string }> = [
  { re: headingRe("summary|professional summary|career summary|profile|professional profile|about me|about|objective|career objective"), title: "Summary", kind: "summary" },
  { re: headingRe("experience|work experience|professional experience|relevant experience|employment|employment history|career history|work history|internships?"), title: "Experience", kind: "experience" },
  { re: headingRe("education|academic|academics|academic background|qualifications?"), title: "Education", kind: "education" },
  { re: headingRe("skills|technical skills|core skills|key skills|skill set|skillset|technologies|tech stack|competencies|core competencies|tools"), title: "Skills", kind: "skills" },
  { re: headingRe("projects|personal projects|side projects|key projects|academic projects"), title: "Projects", kind: "projects" },
  { re: headingRe("certifications?|licenses?|courses?|training"), title: "Certifications", kind: "certifications" },
  { re: headingRe("publications?|papers?|articles?|blog"), title: "Publications", kind: "publications" },
  { re: headingRe("languages?|spoken languages"), title: "Languages", kind: "languages" },
  { re: headingRe("achievements?|awards?|honors?|accomplishments"), title: "Achievements", kind: "achievements" },
  { re: headingRe("volunteering|volunteer work|volunteer"), title: "Volunteering", kind: "volunteering" },
];

/** Headings that indicate the resume text ended (content after is ignored). */
const TERMINAL_HEADINGS = /^(?:references|references available on request)\s*[:|•–—-]?\s*$/i;

const EMAIL_RE = /\b[\w.+-]+@[\w-]+\.[\w.]{2,}\b/;
const PHONE_CANDIDATE_RE = /(\+?\d[\d\s().-]{7,}\d)/g;
const LINK_RE = /https?:\/\/[\w./~%?&=:#@+-]+|www\.[\w./~%?&=:#@+-]+|(?<![\w@/])(?:github|gitlab|bitbucket|linkedin|leetcode|hackerrank|stackoverflow|dev\.to|medium|portfolio|blog)\.(?:com|io|org|dev|me|in)\/[\w./~%?=&@+-]+/gi;

const BULLET_RE = /^\s*(?:[-•*·—–>▪◦›●■□◆◇✓✔➢➤►‣⁃]|\d+[.)]|[a-z][.)])\s+/;

/**
 * Parse plain-text or markdown resume content into structured sections.
 * PDFs should be converted to text first (e.g. `pdftotext`) and passed here.
 */
export function parseResume(source: string): ParsedResume {
  const text = source
    .replace(/\r\n?/g, "\n")
    .replace(/[   ]/g, " ")
    .replace(/[]/g, "•") // Word/PDF private-use bullet glyphs
    .trim();
  const lines = text.split("\n");

  const sections: ResumeSection[] = [];
  let current: ResumeSection | null = null;

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;

    const heading = KNOWN_HEADINGS.find((h) => h.re.test(line));
    if (heading) {
      if (current) sections.push(current);
      current = { title: heading.title, kind: heading.kind, lines: [], text: "" };
      continue;
    }
    if (TERMINAL_HEADINGS.test(line)) {
      if (current) sections.push(current);
      current = null;
      break;
    }

    // A short, all-caps line that matches nothing known is likely a custom
    // section heading, e.g. "OPEN SOURCE", "LEADERSHIP".
    if (line.length <= 40 && /^[A-Z][A-Z &/]+$/.test(line) && line.replace(/[^A-Z]/g, "").length >= 4) {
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
  const phone = extractPhone(text);
  const links = Array.from(new Set(Array.from(text.matchAll(LINK_RE), (m) => m[0])));
  const name = inferName(lines);

  const skills = recognizeSkills(text);

  const experienceSections = sections.filter((s) => s.kind === "experience");
  const expLines = experienceSections.flatMap((s) => s.lines);
  let bullets = expLines.filter(isBullet);
  // PDFs often drop bullet glyphs. Fall back to sentence-like lines that start
  // with a verb-ish word and read like an achievement.
  if (bullets.length === 0) {
    bullets = expLines.filter((l) => l.length >= 35 && /^[A-Z][a-z]+(ed|ing)?\b/.test(l) && !DATE_RANGE_RE().test(l));
  }

  const words = text.split(/\s+/).filter(Boolean);

  return {
    text,
    name,
    email,
    phone,
    location: extractLocation(text),
    links,
    sections,
    skills,
    bullets,
    yearsExperience: computeYearsExperience(experienceSections.map((s) => s.text).join("\n") || text),
    wordCount: words.length,
    charCount: text.length,
  };
}

function extractPhone(text: string): string | undefined {
  for (const m of text.matchAll(PHONE_CANDIDATE_RE)) {
    const candidate = m[1].trim();
    const digits = candidate.replace(/\D/g, "");
    if (digits.length < 10 || digits.length > 15) continue;
    // Year ranges like "2019 - 2023" or "2019-2023 2024" are not phone numbers.
    if (/^(19|20)\d{2}\s*[-–—]\s*(19|20)\d{2}/.test(candidate)) continue;
    if (/^(19|20)\d{2}\s+(19|20)\d{2}/.test(candidate)) continue;
    return candidate;
  }
  return undefined;
}

function inferName(lines: string[]): string | undefined {
  // Heuristic: the first non-empty, non-heading line that starts uppercase,
  // has no email/URL, and is at most 4 words.
  for (const raw of lines.slice(0, 8)) {
    const line = raw.trim().split(/\s*[|•·]\s*/)[0];
    if (!line) continue;
    if (/^\d/.test(line)) continue;
    LINK_RE.lastIndex = 0;
    if (EMAIL_RE.test(line) || LINK_RE.test(line)) continue;
    if (KNOWN_HEADINGS.some((h) => h.re.test(line))) continue;
    if (line.length > 40) continue;
    const words = line.split(/\s+/);
    if (words.length > 4) continue;
    if (!/^[A-Z]/.test(line)) continue;
    if (/[,:@]/.test(line)) continue;
    return line;
  }
  return undefined;
}

const PLACE_SUFFIX =
  /^(?:[A-Z]{2}|India|USA|United States|UK|United Kingdom|Canada|Germany|France|Netherlands|Spain|Ireland|Australia|Singapore|UAE|Japan|Remote|[A-Z][a-z]+(?: [A-Z][a-z]+)?)$/;

function extractLocation(text: string): string | undefined {
  // Look at header segments first ("Bangalore, India | +91 ... | email").
  for (const line of text.split("\n").slice(0, 10)) {
    for (const seg of line.split(/\s*[|•·]\s*/)) {
      const s = seg.trim().replace(/^(?:location|based in)\s*[:-]?\s*/i, "");
      if (s.length > 45 || EMAIL_RE.test(s)) continue;
      const m = s.match(/^([A-Z][a-zA-Z.]+(?: [A-Z][a-zA-Z.]+){0,2}),\s*([A-Za-z][A-Za-z ]{1,25})$/);
      if (m && PLACE_SUFFIX.test(m[2].trim())) return `${m[1]}, ${m[2].trim()}`;
    }
  }
  const match = text.match(/\b([A-Z][a-z]+(?: [A-Z][a-z]+)?),\s*([A-Z]{2})\b(?:\s+\d{5})?/);
  return match ? `${match[1]}, ${match[2]}` : undefined;
}

function isBullet(line: string): boolean {
  return BULLET_RE.test(line);
}

// ── Experience years ────────────────────────────────────────────────────────

const MONTHS: Record<string, number> = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, sept: 8, oct: 9, nov: 10, dec: 11,
};

const DATE_PART = String.raw`(?:(?:(jan|feb|mar|apr|may|jun|jul|aug|sept?|oct|nov|dec)[a-z]*\.?\s*,?\s*)|(\d{1,2})\s*[/.-]\s*)?((?:19|20)\d{2})`;
const DATE_RANGE_RE = () =>
  new RegExp(
    `${DATE_PART}\\s*(?:-|–|—|to|till|until)\\s*(?:${DATE_PART}|(present|current|now|today|ongoing|date))`,
    "gi",
  );

/**
 * Total years of experience: merges every date range ("Jan 2020 – Present",
 * "03/2018 - 06/2021", "2019 - 2022") into non-overlapping intervals. Falls back
 * to explicit "5+ years" claims when no ranges are present.
 */
export function computeYearsExperience(text: string, now = new Date()): number {
  const intervals: Array<[number, number]> = [];
  const nowM = now.getFullYear() * 12 + now.getMonth();
  for (const m of text.matchAll(DATE_RANGE_RE())) {
    const start = toMonth(m[1], m[2], m[3], false);
    const end = m[7] ? nowM : toMonth(m[4], m[5], m[6], true);
    if (start === null || end === null || end < start) continue;
    if (end - start > 50 * 12) continue;
    intervals.push([start, Math.min(end, nowM)]);
  }

  let months = 0;
  if (intervals.length > 0) {
    intervals.sort((a, b) => a[0] - b[0]);
    let [cs, ce] = intervals[0];
    for (const [s, e] of intervals.slice(1)) {
      if (s <= ce) ce = Math.max(ce, e);
      else {
        months += ce - cs;
        [cs, ce] = [s, e];
      }
    }
    months += ce - cs;
  }
  const fromRanges = Math.round((months / 12) * 10) / 10;

  let claimed = 0;
  for (const m of text.matchAll(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b/gi)) {
    const n = Number(m[1]);
    if (n <= 40) claimed = Math.max(claimed, n);
  }
  return Math.max(fromRanges, intervals.length === 0 ? claimed : 0);
}

function toMonth(mon: string | undefined, num: string | undefined, year: string | undefined, isEnd: boolean): number | null {
  if (!year) return null;
  const y = Number(year);
  let month: number;
  if (mon) month = MONTHS[mon.toLowerCase().slice(0, 3)] ?? 0;
  else if (num && Number(num) >= 1 && Number(num) <= 12) month = Number(num) - 1;
  else month = isEnd ? 11 : 0;
  // A bare-year end ("2020 - 2022") means through the end of that year.
  return y * 12 + month + (isEnd && !mon && !num ? 1 : 0);
}

// ── Skills ──────────────────────────────────────────────────────────────────

/** Curated list of skills, matched case-insensitively on word boundaries. */
const SKILL_VOCAB: string[] = [
  "typescript", "javascript", "python", "java", "rust", "c++", "c#", "ruby", "php",
  "kotlin", "scala", "elixir", "dart", "flutter", "sql", "nosql", "html", "css", "sass", "scss", "bash",
  "react", "react native", "angular", "vue", "svelte", "next.js", "nuxt", "node.js", "fastify", "nestjs",
  "django", "flask", "fastapi", "spring", "spring boot", ".net", "laravel",
  "deno", "graphql", "grpc", "apollo", "redux", "zustand", "tailwind", "bootstrap",
  "shadcn", "material-ui", "antd", "webpack", "vite", "rollup", "babel", "eslint", "prettier",
  "docker", "kubernetes", "terraform", "ansible", "puppet", "cloudformation",
  "aws", "azure", "gcp", "heroku", "vercel", "netlify", "cloudflare", "firebase", "supabase",
  "postgresql", "mysql", "sqlite", "mongodb", "redis", "cassandra", "dynamodb", "prisma",
  "elasticsearch", "kafka", "rabbitmq", "pulsar", "snowflake", "bigquery", "redshift",
  "linux", "unix", "nginx", "caddy", "github", "gitlab", "bitbucket",
  "git", "jest", "vitest", "mocha", "cypress", "playwright", "puppeteer", "selenium",
  "testing library", "pytest", "junit", "esbuild", "turborepo",
  "monorepo", "microservices", "micro-frontend", "serverless",
  "ci/cd", "github actions", "jenkins", "circleci", "gitlab ci", "argocd",
  "machine learning", "deep learning", "llm", "openai", "pytorch", "tensorflow", "keras",
  "scikit-learn", "pandas", "numpy", "jupyter", "nlp", "computer vision", "opencv", "langchain",
  "vector database", "embeddings", "fine-tuning", "data science", "data analysis", "etl",
  "airflow", "hadoop", "tableau", "power bi", "looker", "dbt",
  "agile", "scrum", "kanban", "jira", "confluence", "figma",
  "design patterns", "tdd", "clean code", "code review", "mentoring",
  "system design", "distributed systems", "event-driven", "event sourcing", "caching",
  "oauth", "jwt", "saml", "sso", "authentication", "authorization", "rbac", "owasp",
  "pci", "gdpr", "soc2", "encryption", "load balancing", "api gateway", "websocket", "webhooks",
  "prometheus", "grafana", "datadog", "new relic", "sentry", "opentelemetry", "jaeger",
  "unit testing", "integration testing", "e2e", "functional programming", "oop",
  "android", "ios", "seo", "a/b testing", "product management", "stakeholder management",
];

/**
 * Skills that are also common English words. These only count when written the
 * way the technology is written (case-sensitive), e.g. "REST" not "the rest".
 */
const CASE_SENSITIVE_SKILLS: Array<[string, RegExp]> = [
  ["go", /(?<![\w.#+-])(?:Go(?!\s+(?:to|above|beyond|through|over|live|ahead|back|out|for|with|after)\b)|Golang|golang)(?![\w#+-])/],
  ["c", /(?<![\w.#+/-])C(?![\w#+/-])(?=\s*(?:,|\/|\band\b|\bor\b|$|\)|\s+(?:programming|language)))/m],
  ["rest", /\bREST(?:ful)?\b|\bRESTful\b|\bREST APIs?\b/],
  ["solid", /\bSOLID\b/],
  ["spark", /\b(?:Apache\s+)?Spark\b|\bPySpark\b/],
  ["excel", /\b(?:MS\s+|Microsoft\s+)?Excel\b(?!\s+(?:at|in)\b)/],
  ["ai", /\bAI\b|\bGenAI\b/],
  ["rag", /\bRAG\b/],
  ["lambda", /\b(?:AWS\s+)?Lambda\b/],
  ["nx", /\bNx\b/],
  ["express", /\bExpress(?:\.js|JS)?\b|\bexpress(?:\.js|js)\b/],
  ["swift", /\bSwift(?:UI)?\b/],
  ["helm", /\bHelm\b/],
  ["rails", /\bRails\b|\bRuby on Rails\b/i],
  ["bun", /\bBun\b(?=\s*(?:,|\/|\.js|runtime|$))/m],
  ["chef", /\bChef\b(?=[\s,]+(?:Puppet|Ansible|Terraform|cookbook))/],
];

/** Alias spellings → canonical skill name. */
const SKILL_ALIASES: Record<string, string> = {
  golang: "go",
  nextjs: "next.js",
  "next js": "next.js",
  node: "node.js",
  nodejs: "node.js",
  "node js": "node.js",
  reactjs: "react",
  "react.js": "react",
  "vue.js": "vue",
  vuejs: "vue",
  "angular.js": "angular",
  angularjs: "angular",
  postgres: "postgresql",
  psql: "postgresql",
  mongo: "mongodb",
  k8s: "kubernetes",
  "google cloud": "gcp",
  "google cloud platform": "gcp",
  "amazon web services": "aws",
  "microsoft azure": "azure",
  "ci cd": "ci/cd",
  "ci-cd": "ci/cd",
  "continuous integration": "ci/cd",
  "nest.js": "nestjs",
  "tailwind css": "tailwind",
  tailwindcss: "tailwind",
  mui: "material-ui",
  "sk-learn": "scikit-learn",
  sklearn: "scikit-learn",
  "ml": "machine learning",
  "large language models": "llm",
  llms: "llm",
  "rest api": "rest",
  "restful api": "rest",
  "end-to-end testing": "e2e",
  "power-bi": "power bi",
  powerbi: "power bi",
  "spring-boot": "spring boot",
  "dot net": ".net",
  dotnet: ".net",
  "asp.net": ".net",
  "web sockets": "websocket",
  websockets: "websocket",
  "react-native": "react native",
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const boundaryRe = (term: string) => new RegExp(`(?<![\\w+#.])${escapeRe(term)}(?![\\w+#]|\\.\\w)`, "i");

const VOCAB_MATCHERS: Array<[string, RegExp]> = [
  ...SKILL_VOCAB.map((s) => [s, boundaryRe(s)] as [string, RegExp]),
  ...Object.entries(SKILL_ALIASES)
    .filter(([alias]) => !["node", "ml"].includes(alias))
    .map(([alias, canon]) => [canon, boundaryRe(alias)] as [string, RegExp]),
  // Ambiguous aliases that need case/context.
  ["node.js", /\bNode(?:\.js|JS)?\b(?!\s+(?:of|in)\b)/],
  ["machine learning", /\bML\b/],
  ...CASE_SENSITIVE_SKILLS,
];

/** Canonical form of a skill name (aliases collapse to one spelling). */
export function canonicalSkill(skill: string): string {
  const s = skill.toLowerCase().trim();
  return SKILL_ALIASES[s] ?? s;
}

/** Recognize known skills in free text. Returns canonical names, sorted. */
export function recognizeSkills(text: string): string[] {
  const found = new Set<string>();
  for (const [skill, re] of VOCAB_MATCHERS) {
    if (re.test(text)) found.add(skill);
  }
  return Array.from(found).sort();
}

/** How a canonical skill should be written in a resume or letter. */
const SKILL_DISPLAY: Record<string, string> = {
  typescript: "TypeScript", javascript: "JavaScript", "node.js": "Node.js", "next.js": "Next.js", nestjs: "NestJS",
  postgresql: "PostgreSQL", mysql: "MySQL", mongodb: "MongoDB", sqlite: "SQLite", dynamodb: "DynamoDB", nosql: "NoSQL",
  graphql: "GraphQL", grpc: "gRPC", aws: "AWS", gcp: "GCP", sql: "SQL", html: "HTML", css: "CSS", scss: "SCSS",
  "ci/cd": "CI/CD", "github actions": "GitHub Actions", github: "GitHub", gitlab: "GitLab", "gitlab ci": "GitLab CI",
  circleci: "CircleCI", argocd: "Argo CD", ios: "iOS", llm: "LLMs", ai: "AI", nlp: "NLP", rag: "RAG", etl: "ETL",
  rest: "REST", solid: "SOLID", tdd: "TDD", oop: "OOP", jwt: "JWT", oauth: "OAuth", sso: "SSO", saml: "SAML",
  rbac: "RBAC", owasp: "OWASP", gdpr: "GDPR", soc2: "SOC 2", pci: "PCI", e2e: "E2E testing", seo: "SEO",
  "c++": "C++", "c#": "C#", ".net": ".NET", php: "PHP", "scikit-learn": "scikit-learn", numpy: "NumPy",
  pytorch: "PyTorch", tensorflow: "TensorFlow", opencv: "OpenCV", openai: "OpenAI", langchain: "LangChain",
  "power bi": "Power BI", dbt: "dbt", bigquery: "BigQuery", elasticsearch: "Elasticsearch", rabbitmq: "RabbitMQ",
  fastapi: "FastAPI", "material-ui": "Material UI", antd: "Ant Design", vite: "Vite", vitest: "Vitest",
  "react native": "React Native", "spring boot": "Spring Boot", websocket: "WebSockets", "a/b testing": "A/B testing",
  "api gateway": "API gateway", opentelemetry: "OpenTelemetry", "new relic": "New Relic", supabase: "Supabase",
  nx: "Nx", jupyter: "Jupyter", "testing library": "Testing Library",
};

/** Human-facing spelling of a canonical skill ("postgresql" → "PostgreSQL"). */
export function displaySkill(skill: string): string {
  const s = canonicalSkill(skill);
  if (SKILL_DISPLAY[s]) return SKILL_DISPLAY[s];
  // Concepts read naturally in lowercase; product names get a capital.
  if (/\s/.test(s) || s.includes("-")) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}
