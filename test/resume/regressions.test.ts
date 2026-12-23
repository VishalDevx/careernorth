import { describe, expect, it } from "vitest";
import { computeYearsExperience, parseResume, recognizeSkills } from "../../src/resume/parser.js";
import { analyzeJobFit } from "../../src/jobs/fit.js";

describe("parser regressions", () => {
  it("does not mistake a year range for a phone number", () => {
    const r = parseResume(`Asha Rao
asha@example.com

EXPERIENCE
Acme — Engineer (2019 - 2023)
- Built things`);
    expect(r.phone).toBeUndefined();
  });

  it("still finds real phone numbers in several formats", () => {
    expect(parseResume("A B\n+91 98765 43210").phone).toContain("98765");
    expect(parseResume("A B\n(415) 555-0134").phone).toContain("555");
  });

  it("finds non-US locations in a pipe-separated header", () => {
    const r = parseResume("Asha Rao\nBengaluru, India | asha@example.com | +91 98765 43210");
    expect(r.location).toBe("Bengaluru, India");
    expect(r.name).toBe("Asha Rao");
  });

  it("ignores skills that are just English words", () => {
    const found = recognizeSkills(
      "You will go above and beyond, own the rest of the roadmap, and excel at building solid relationships with express urgency.",
    );
    expect(found).not.toContain("go");
    expect(found).not.toContain("rest");
    expect(found).not.toContain("solid");
    expect(found).not.toContain("excel");
    expect(found).not.toContain("express");
  });

  it("recognizes those skills when written as technologies", () => {
    const found = recognizeSkills("Go, REST APIs, SOLID principles, Express.js and Excel.");
    expect(found).toEqual(expect.arrayContaining(["go", "rest", "solid", "express", "excel"]));
  });

  it("collapses aliases to one canonical skill", () => {
    const found = recognizeSkills("Postgres, k8s, NodeJS, ReactJS, Golang, GCP");
    expect(found).toEqual(expect.arrayContaining(["postgresql", "kubernetes", "node.js", "react", "go", "gcp"]));
    expect(found).not.toContain("postgres");
    expect(found).not.toContain("k8s");
  });

  it("matches resume aliases against job-description spellings", () => {
    const resume = parseResume("Dev One\n\nSKILLS\nPostgres, K8s, Node");
    const fit = analyzeJobFit(resume, { description: "Must know PostgreSQL, Kubernetes and Node.js." });
    expect(fit.missingSkills).toEqual([]);
  });

  it("finds bullets when a PDF dropped the bullet glyphs", () => {
    const r = parseResume(`Dev One

EXPERIENCE
Acme Corp, Senior Engineer, Jan 2020 – Present
Built a billing platform processing 2M invoices per month
Reduced p95 latency by 45% by introducing Redis caching
Led a team of 4 engineers through a Kubernetes migration`);
    expect(r.bullets.length).toBe(3);
  });

  it("handles common heading variants", () => {
    const r = parseResume("X Y\n\nWork Experience:\n- Did\n\nSkills & Tools\nReact\n\nInternships\n- Intern");
    const kinds = r.sections.map((s) => s.kind);
    expect(kinds).toContain("experience");
    expect(kinds).toContain("skills");
  });
});

describe("computeYearsExperience", () => {
  const now = new Date(2025, 5, 1); // Jun 2025

  it("counts month-year ranges up to present", () => {
    expect(computeYearsExperience("Jan 2020 – Present", now)).toBeCloseTo(5.4, 1);
  });

  it("merges overlapping ranges instead of double counting", () => {
    const y = computeYearsExperience("2018 - 2020\n2019 - 2021", now);
    expect(y).toBe(4);
  });

  it("supports numeric month formats", () => {
    expect(computeYearsExperience("03/2019 - 03/2021", now)).toBe(2);
  });

  it("falls back to explicit claims", () => {
    expect(computeYearsExperience("Engineer with 6+ years of experience", now)).toBe(6);
  });
});
