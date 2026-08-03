import { describe, expect, it } from "vitest";
import { parseResume } from "../../src/resume/parser.js";
import { tailorResume } from "../../src/tailor/tailor.js";

const RESUME = `Sara Lee
sara@example.com
+1 202 555 0100
New York, NY

SUMMARY
Backend engineer with 5+ years in Go, TypeScript, and Kubernetes.

EXPERIENCE
TechCorp — Backend Engineer (2020 - 2024)
  - Built Go microservices on Kubernetes.
  - Owned PostgreSQL and Redis data stores.
  - Shipped a Kafka event pipeline.

EDUCATION
B.S. Computer Science (2019)

SKILLS
Go, TypeScript, Kubernetes, PostgreSQL, Redis, Kafka, Docker, AWS
`;

describe("tailorResume", () => {
  it("names the role and company in the pitch and letter", () => {
    const resume = parseResume(RESUME);
    const t = tailorResume(resume, {
      title: "Senior Platform Engineer",
      company: "Nimbus",
      description: "Senior Platform Engineer at Nimbus. Go, Kubernetes, PostgreSQL, Kafka.",
    });
    expect(t.pitch).toContain("Nimbus");
    expect(t.pitch).toContain("Senior Platform Engineer");
    expect(t.coverLetter).toContain("Nimbus");
    expect(t.coverLetter).toContain("Senior Platform Engineer");
    expect(t.coverLetter).toContain("Sara Lee");
  });

  it("highlights matched skills", () => {
    const resume = parseResume(RESUME);
    const t = tailorResume(resume, {
      description: "We use Go, Kubernetes, PostgreSQL, Kafka, Redis and React.",
    });
    expect(t.highlightSkills).toContain("go");
    expect(t.highlightSkills).toContain("kubernetes");
    expect(t.summaryDraft.toLowerCase()).toContain("go");
  });

  it("generates a complete cover letter", () => {
    const resume = parseResume(RESUME);
    const t = tailorResume(resume, { description: "Backend role." });
    expect(t.coverLetter.length).toBeGreaterThan(100);
    expect(t.coverLetter).toMatch(/Dear .* hiring team/i);
  });
});
