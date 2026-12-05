import { describe, expect, it } from "vitest";
import { parseResume, recognizeSkills } from "../../src/resume/parser.js";

const SAMPLE = `Vishal Sharma
vishal@example.com
+91 98765 43210
Bangalore, IN
github.com/vishalsharma

SUMMARY
Senior full-stack engineer with 6+ years building web platforms with TypeScript, React, and Node.

EXPERIENCE
Acme Corp — Senior Engineer (2020 - 2024)
  - Built a microservices platform on Kubernetes that cut deploy time 70%.
  - Led migration to TypeScript; mentored 5 engineers.
  - Shipped a GraphQL API serving 2M requests/day.

WORK EXPERIENCE
Beta Inc — Software Engineer (2018 - 2020)
  * Developed React dashboards used by 40k monthly users.
  * Improved CI/CD with GitHub Actions.

EDUCATION
B.Tech Computer Science, Some University (2018)

SKILLS
TypeScript, React, Node.js, GraphQL, Docker, Kubernetes, AWS, PostgreSQL, Redis, CI/CD
`;

describe("parseResume", () => {
  it("extracts contact info", () => {
    const r = parseResume(SAMPLE);
    expect(r.name).toBe("Vishal Sharma");
    expect(r.email).toBe("vishal@example.com");
    expect(r.phone).toContain("98765");
    expect(r.location).toMatch(/Bangalore/);
    expect(r.links.length).toBeGreaterThan(0);
  });

  it("splits sections and recognizes kinds", () => {
    const r = parseResume(SAMPLE);
    const titles = r.sections.map((s) => s.title);
    expect(titles).toContain("Summary");
    expect(titles).toContain("Experience");
    expect(titles).toContain("Education");
    expect(titles).toContain("Skills");
  });

  it("collects skills from the Skills section", () => {
    const r = parseResume(SAMPLE);
    expect(r.skills).toContain("typescript");
    expect(r.skills).toContain("kubernetes");
    expect(r.skills).toContain("graphql");
  });

  it("collects bullet lines from experience sections", () => {
    const r = parseResume(SAMPLE);
    expect(r.bullets.length).toBeGreaterThanOrEqual(5);
    expect(r.bullets.some((b) => b.includes("microservices"))).toBe(true);
  });

  it("counts words and characters", () => {
    const r = parseResume(SAMPLE);
    expect(r.wordCount).toBeGreaterThan(50);
    expect(r.charCount).toBeGreaterThan(100);
  });

  it("parses headings with trailing colons", () => {
    const r = parseResume(
      SAMPLE.replace(/^SUMMARY$/m, "SUMMARY:").replace(/^WORK EXPERIENCE$/m, "WORK EXPERIENCE:"),
    );
    expect(r.sections.map((s) => s.kind)).toEqual(["summary", "experience", "experience", "education", "skills"]);
    expect(r.wordCount).toBeGreaterThan(50);
    expect(r.skills.length).toBeGreaterThan(5);
  });

  it("keeps content when no headings are recognized", () => {
    const noHeadings = SAMPLE.replace(/^(SUMMARY|EXPERIENCE|EDUCATION|SKILLS)$/gm, "").replace(/\n{3,}/g, "\n\n");
    const r = parseResume(noHeadings);
    expect(r.wordCount).toBeGreaterThan(50);
    expect(r.skills).toContain("typescript");
    expect(r.skills).toContain("kubernetes");
    expect(r.sections.length).toBe(1);
  });

  it("recognizes skills outside a Skills section", () => {
    const noSkills = SAMPLE.replace(/^SKILLS\n[\s\S]*$/, "");
    const r = parseResume(noSkills);
    expect(r.skills).toContain("typescript");
    expect(r.skills).toContain("graphql");
    expect(r.skills).toContain("kubernetes");
  });

  it("handles empty input", () => {
    const r = parseResume("   \n\n ");
    expect(r.sections).toEqual([]);
    expect(r.wordCount).toBe(0);
  });
});

describe("recognizeSkills", () => {
  it("finds skills in arbitrary text", () => {
    const found = recognizeSkills("Experience with Kubernetes, Go, and Postgres at scale.");
    expect(found).toContain("kubernetes");
    expect(found).toContain("go");
    expect(found).toContain("postgresql");
  });

  it("does not match substrings", () => {
    expect(recognizeSkills("reacts quickly to feedback")).not.toContain("react");
  });
});
