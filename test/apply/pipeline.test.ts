import { describe, expect, it, afterEach } from "vitest";
import { parseResume } from "../../src/resume/parser.js";
import { prepareApplication } from "../../src/apply/pipeline.js";
import type { JobPosting } from "../../src/jobs/fit.js";
import type { RewriteFn } from "../../src/apply/pipeline.js";

const STRONG_RESUME = `Vishal Sharma
vishal@example.com
+91 98765 43210
Bangalore, IN

SUMMARY
Backend engineer focused on Node.js, PostgreSQL, Docker, Kubernetes, AWS and CI/CD.

EXPERIENCE
Acme Corp — Senior Engineer (2020 - 2024)
  - Built a Kubernetes platform that cut deploy time 70%.
  - Led a GraphQL API in Node serving 2M requests/day.
  - Migrated to PostgreSQL and improved query latency 40%.
  - Automated CI/CD with GitHub Actions, raising test coverage to 85%.

EDUCATION
B.Tech Computer Science, Some University (2018)

SKILLS
Node.js, PostgreSQL, Docker, Kubernetes, AWS, CI/CD, GraphQL, TypeScript, Redis
`;

const JD: JobPosting = {
  title: "Senior Backend Engineer",
  company: "Acme",
  description:
    "Senior Backend Engineer at Acme. Requirements: Node.js, PostgreSQL, Docker, Kubernetes, AWS, GraphQL, Redis, CI/CD. 5+ years of experience. Bachelor's degree required.",
};

const WEAK_RESUME = `Vishal Sharma
vishal@example.com
+91 98765 43210

I am a person who likes to work on things. I have done some stuff over the years and enjoyed it.`;

describe("prepareApplication", () => {
  afterEach(() => {
    delete process.env.OPENAI_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    delete process.env.OPENROUTER_API_KEY;
  });

  it("accepts a tailored resume that clears the ATS gate", async () => {
    const rewrite: RewriteFn = async () => STRONG_RESUME;
    const prepared = await prepareApplication(parseResume(STRONG_RESUME), JD, {
      minAts: 80,
      rewrite,
    });
    expect(prepared.ready).toBe(true);
    expect(prepared.atsScore).toBeGreaterThanOrEqual(80);
    expect(prepared.resumeText).toContain("vishal@example.com");
  });

  it("skips resumes below the minimum ATS score", async () => {
    const rewrite: RewriteFn = async () => WEAK_RESUME;
    const prepared = await prepareApplication(parseResume(WEAK_RESUME), JD, {
      minAts: 80,
      rewrite,
    });
    expect(prepared.ready).toBe(false);
    expect(prepared.atsScore).toBeLessThan(80);
    expect(prepared.notes.join(" ")).toMatch(/threshold/i);
  });

  it("always keeps the contact header even if the rewrite drops it", async () => {
    const withoutHeader = STRONG_RESUME.replace(/^vishal@example\.com$/m, "").replace(
      /^\+91 98765 43210$/m,
      "",
    );
    const rewrite: RewriteFn = async () => withoutHeader;
    const prepared = await prepareApplication(parseResume(STRONG_RESUME), JD, {
      minAts: 80,
      rewrite,
    });
    expect(prepared.resumeText).toContain("vishal@example.com");
    expect(prepared.resumeText).toContain("98765 43210");
  });

  it("uses deterministic tailoring when no LLM is configured", async () => {
    process.env.OPENAI_API_KEY = "";
    process.env.ANTHROPIC_API_KEY = "";
    const prepared = await prepareApplication(parseResume(STRONG_RESUME), JD, { minAts: 80 });
    expect(prepared.resumeText.length).toBeGreaterThan(100);
    expect(prepared.notes.join(" ")).toMatch(/No LLM key/i);
  });

  it("falls back to the deterministic draft when the LLM rewrite throws", async () => {
    const rewrite: RewriteFn = async () => {
      throw new Error("boom");
    };
    const prepared = await prepareApplication(parseResume(STRONG_RESUME), JD, {
      rewrite,
    });
    expect(prepared.resumeText.length).toBeGreaterThan(100);
    expect(prepared.notes.join(" ")).toMatch(/LLM rewrite failed/i);
  });
});
