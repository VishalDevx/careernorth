import { describe, expect, it } from "vitest";
import { normalizeGithubUsername, githubProjectsSection, type GithubProfile } from "../../web/lib/github-profile";
import { bookmarkletHref, kitAutofillPayload, profileAutofillData } from "../../web/lib/autofill";
import { DEFAULT_PROFILE, DEFAULT_APPLY } from "../../web/lib/user-store";
import { parseResume } from "../../src/resume/parser";

describe("normalizeGithubUsername", () => {
  it("accepts names, @names and profile URLs", () => {
    expect(normalizeGithubUsername("octocat")).toBe("octocat");
    expect(normalizeGithubUsername("@octocat")).toBe("octocat");
    expect(normalizeGithubUsername("https://github.com/Octo-Cat/")).toBe("Octo-Cat");
    expect(normalizeGithubUsername("github.com/octocat?tab=repositories")).toBe("octocat");
  });
  it("rejects anything that isn't a valid login", () => {
    expect(normalizeGithubUsername("")).toBeNull();
    expect(normalizeGithubUsername("-bad")).toBeNull();
    expect(normalizeGithubUsername("has space")).toBeNull();
    expect(normalizeGithubUsername("../etc")).toBeNull();
  });
});

describe("githubProjectsSection", () => {
  const profile: GithubProfile = {
    login: "dev",
    name: "Dev",
    bio: null,
    location: null,
    blog: null,
    company: null,
    url: "https://github.com/dev",
    followers: 0,
    publicRepos: 2,
    createdAt: "2023-01-01T00:00:00Z",
    topLanguages: ["TypeScript"],
    repos: [
      {
        name: "flow",
        url: "https://github.com/dev/flow",
        description: "Workflow engine with queues ",
        language: "TypeScript",
        languages: ["TypeScript", "CSS"],
        topics: [],
        stars: 12,
        forks: 3,
        homepage: null,
        pushedAt: "2026-12-01T00:00:00Z",
        readme: "",
      },
    ],
  };
  it("writes a PROJECTS section with stack, link and stars", () => {
    const out = githubProjectsSection(profile);
    expect(out.split("\n")[0]).toBe("PROJECTS");
    expect(out).toContain("flow — TypeScript, CSS — https://github.com/dev/flow");
    expect(out).toContain("  - Workflow engine with queues.");
    expect(out).toContain("12 GitHub stars, 3 forks");
  });
});

describe("autofill", () => {
  const resume = parseResume(
    [
      "Asha Rao",
      "asha@example.com | +91 90000 00000 | Pune, India",
      "",
      "EXPERIENCE",
      "Backend Engineer — Acme — Jan 2022 – Present",
      "- Built payment APIs in Node.js",
    ].join("\n"),
  );
  const profile = {
    ...DEFAULT_PROFILE,
    name: "asha",
    location: "Pune, India",
    apply: { ...DEFAULT_APPLY, linkedin: "linkedin.com/in/asha", noticePeriod: "30 days", relocate: "yes" as const },
  };

  it("builds field values from the profile and resume", () => {
    const d = profileAutofillData(profile, "login@example.com", resume);
    expect(d.firstName).toBe("Asha");
    expect(d.lastName).toBe("Rao");
    expect(d.email).toBe("asha@example.com");
    expect(d.linkedin).toBe("https://linkedin.com/in/asha");
    expect(d.city).toBe("Pune");
    expect(d.relocate).toBe("Yes");
    expect(d.currentTitle).toBe("Backend Engineer");
    expect(d.currentCompany).toBe("Acme");
  });

  it("marks kit payloads so the bookmark can recognise and expire them", () => {
    const p = JSON.parse(kitAutofillPayload("Dear team", [{ id: "why-company", question: "", answer: "Because" }], "Stripe"));
    expect(p.__careernorth).toBe(1);
    expect(p.company).toBe("Stripe");
    expect(p.whyCompany).toBe("Because");
    expect(Date.now() - p.at).toBeLessThan(5000);
  });

  it("produces a bookmarklet that is valid JavaScript", () => {
    const href = bookmarkletHref(profileAutofillData(profile, "x@example.com", resume));
    expect(href.startsWith("javascript:")).toBe(true);
    const code = decodeURIComponent(href.slice("javascript:".length));
    // Parses without running (the filler needs a browser DOM).
    expect(() => new Function(`return async () => { ${code} }`)).not.toThrow();
    expect(code).toContain('"firstName":"Asha"');
  });
});
