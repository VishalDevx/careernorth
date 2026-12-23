import { describe, expect, it } from "vitest";
import { findEchoes } from "../../src/tailor/echo.js";
import { daysQuiet, followUpDraft, followUpDue, funnel, isStale } from "../../src/tracker/followup.js";

const POSTING =
  "You will translate the client's business needs into data solutions and follow their delivery with the engineering team. Experience with Python, SQL and dbt.";

describe("findEchoes", () => {
  it("finds a clause lifted from the posting", () => {
    const hits = findEchoes("In my last role I translate the client's business needs into data solutions every day.", POSTING);
    expect(hits).toHaveLength(1);
    expect(hits[0].text).toBe("translate the client's business needs into data solutions");
  });

  it("allows reused keywords and short shared phrases", () => {
    expect(findEchoes("I built dbt models in Python and SQL for a retail client.", POSTING)).toEqual([]);
  });

  it("ignores stock phrasing that carries none of the posting's content", () => {
    const posting = "You will work closely with the team to ship features.";
    expect(findEchoes("At Acme I will work closely with the team on releases.", posting)).toEqual([]);
  });

  it("skips text the draft openly quotes", () => {
    const draft = 'You asked for someone who can "translate the client\'s business needs into data solutions". At Acme I did that.';
    expect(findEchoes(draft, POSTING)).toEqual([]);
  });
});

describe("follow-ups", () => {
  const DAY = 86_400_000;
  const now = Date.UTC(2026, 11, 23);

  it("counts quiet days from the last contact", () => {
    expect(daysQuiet({ status: "applied", updatedAt: now, appliedAt: now - 12 * DAY }, now)).toBe(12);
    expect(daysQuiet({ status: "applied", updatedAt: now, appliedAt: now - 12 * DAY, followUps: [now - 3 * DAY] }, now)).toBe(3);
  });

  it("suggests at most two follow-ups, then a stale close", () => {
    const base = { status: "applied" as const, updatedAt: now, appliedAt: now - 15 * DAY };
    expect(followUpDue(base, now)).toBe(true);
    expect(followUpDue({ ...base, status: "interview" }, now)).toBe(false);
    expect(followUpDue({ ...base, followUps: [now - 11 * DAY, now - 10 * DAY] }, now)).toBe(false);
    expect(followUpDue({ ...base, appliedAt: now - 5 * DAY }, now)).toBe(false);
    expect(isStale({ ...base, appliedAt: now - 61 * DAY }, now)).toBe(true);
    expect(followUpDue({ ...base, appliedAt: now - 61 * DAY }, now)).toBe(false);
  });

  it("writes a short draft naming the role and company", () => {
    const d = followUpDraft({ company: "Acme", role: "Data Engineer", name: "Asha", appliedAt: now - 9 * DAY, now });
    expect(d).toContain("Data Engineer at Acme last week");
    expect(d.endsWith("Asha")).toBe(true);
    expect(followUpDraft({ company: "Acme", sent: 1 })).toMatch(/once more/);
  });

  it("counts the funnel cumulatively", () => {
    const f = funnel([
      { status: "saved" },
      { status: "applied" },
      { status: "applied" },
      { status: "interview" },
      { status: "offer" },
      { status: "rejected", reachedInterview: true },
      { status: "rejected" },
    ]);
    expect(f).toEqual({ applied: 6, interviews: 3, offers: 1, waiting: 2, responseRate: 50 });
  });
});
