import { describe, expect, it } from "vitest";
import { parseResume } from "../../src/resume/parser.js";
import { analyzeJobFit } from "../../src/jobs/fit.js";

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

describe("analyzeJobFit", () => {
  it("recommends a strong match", () => {
    const resume = parseResume(RESUME);
    const fit = analyzeJobFit(resume, {
      title: "Backend Engineer",
      company: "Acme",
      description:
        "Looking for a senior backend engineer with 3+ years of Go, Kubernetes, PostgreSQL and Kafka experience.",
    });
    expect(fit.score).toBeGreaterThanOrEqual(65);
    expect(fit.verdict).toBe("recommended");
    expect(fit.matchedSkills).toContain("go");
    expect(fit.matchedSkills).toContain("kafka");
  });

  it("flags a poor match", () => {
    const resume = parseResume(RESUME);
    const fit = analyzeJobFit(resume, {
      description:
        "We need a Machine Learning engineer with Python, PyTorch, TensorFlow and NLP experience.",
    });
    expect(fit.score).toBeLessThanOrEqual(45);
    expect(fit.verdict).toBe("not-recommended");
    expect(fit.missingSkills).toContain("python");
    expect(fit.keyGaps.length).toBeGreaterThan(0);
  });

  it("detects seniority expectations", () => {
    const resume = parseResume(RESUME);
    const fit = analyzeJobFit(resume, {
      description: "Senior engineer role, 5+ years experience required.",
    });
    expect(fit.seniority).toContain("senior");
  });

  it("penalizes degree requirements when education is present", () => {
    const resume = parseResume(RESUME);
    const fit = analyzeJobFit(resume, {
      description: "Requires a bachelor's degree and Go experience.",
    });
    expect(fit.score).toBeGreaterThan(0);
  });
});
