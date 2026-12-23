import { describe, expect, it } from "vitest";
import { parseResume } from "../../src/resume/parser.js";
import { scoreResume, atsGrade } from "../../src/ats/scorer.js";

const STRONG_RESUME = `Jane Doe
jane@example.com
+1 415 555 0100
San Francisco, CA
linkedin.com/in/janedoe github.com/janedoe

SUMMARY
Senior backend engineer with 7+ years building scalable systems in Go, Python, and TypeScript.

EXPERIENCE
Acme Corp — Senior Engineer (2019 - 2024)
  - Architected a distributed event pipeline processing 50M events/day.
  - Reduced p95 latency 60% by introducing caching and index tuning.
  - Led a team of 6, shipping quarterly on schedule.
  - Automated deploys, cutting release time from 4 hours to 12 minutes.

WORK EXPERIENCE
Beta Inc — Backend Engineer (2016 - 2019)
  - Built REST APIs in Python serving 10k requests/second.
  - Migrated the monolith to Docker and Kubernetes.
  - Improved test coverage from 40% to 90%.

EDUCATION
B.S. Computer Science, State University (2016)

SKILLS
Go, Python, TypeScript, Kubernetes, Docker, PostgreSQL, Redis, Kafka, AWS, GraphQL, REST, CI/CD, Terraform, Prometheus, gRPC
`;

const WEAK_RESUME = `John Doe
john@example.com

SUMMARY
I did some work.

EXPERIENCE
Some Company
Worked on stuff and things. Did a lot of hard work for many years on various projects. It was a good experience overall and I enjoyed it.

EDUCATION
Degree

SKILLS
Computer stuff
`;

describe("scoreResume", () => {
  it("scores a strong resume high", () => {
    const r = parseResume(STRONG_RESUME);
    const report = scoreResume(r);
    expect(report.total).toBeGreaterThanOrEqual(75);
    expect(atsGrade(report.total)).toBe("Excellent");
  });

  it("scores a weak resume low", () => {
    const r = parseResume(WEAK_RESUME);
    const report = scoreResume(r);
    expect(report.total).toBeLessThanOrEqual(55);
    expect(report.improvements.length).toBeGreaterThan(0);
  });

  it("rewards keyword match against a job description", () => {
    const r = parseResume(STRONG_RESUME);
    const jd = "We need Go, Kubernetes, PostgreSQL, Kafka and Redis skills.";
    const withJd = scoreResume(r, jd);
    expect(withJd.matchedSkills).toContain("go");
    expect(withJd.matchedSkills).toContain("kubernetes");
    expect(withJd.breakdown.keywords.earned).toBeGreaterThanOrEqual(20);
  });

  it("flags skills missing from the resume", () => {
    const r = parseResume(STRONG_RESUME);
    const jd = "We need Go, Kubernetes, and Java Spring experience.";
    const report = scoreResume(r, jd);
    expect(report.missingSkills).toContain("java");
    expect(report.improvements.some((i) => i.includes("java"))).toBe(true);
  });

  it("max score is 100", () => {
    const r = parseResume(STRONG_RESUME);
    expect(scoreResume(r).total).toBeLessThanOrEqual(100);
  });

  it("category maximums add up to exactly 100", () => {
    const report = scoreResume(parseResume(STRONG_RESUME));
    const sum = Object.values(report.breakdown).reduce((n, c) => n + c.max, 0);
    expect(sum).toBe(100);
    for (const c of Object.values(report.breakdown)) expect(c.earned).toBeLessThanOrEqual(c.max);
  });
});

describe("atsGrade", () => {
  it("grades by band", () => {
    expect(atsGrade(90)).toBe("Excellent");
    expect(atsGrade(75)).toBe("Good");
    expect(atsGrade(55)).toBe("Fair");
    expect(atsGrade(30)).toBe("Weak");
  });
});
