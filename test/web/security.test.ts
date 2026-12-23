import { describe, expect, it } from "vitest";
import { rateLimit, resetRateLimit, clientIp } from "../../web/lib/rate-limit";
import { passwordProblem, passwordStrength, MAX_PASSWORD_LENGTH } from "../../web/lib/password-rules";
import { hashPassword, verifyPassword, fakeVerify } from "../../web/lib/password";

describe("rateLimit", () => {
  it("allows up to the limit, then blocks with a retry time", () => {
    const key = `t:${Math.random()}`;
    for (let i = 0; i < 3; i++) expect(rateLimit(key, 3, 60_000).ok).toBe(true);
    const blocked = rateLimit(key, 3, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
    expect(blocked.retryAfter).toBeLessThanOrEqual(60);
  });
  it("keys are independent and can be reset", () => {
    const a = `a:${Math.random()}`;
    const b = `b:${Math.random()}`;
    rateLimit(a, 1, 60_000);
    expect(rateLimit(a, 1, 60_000).ok).toBe(false);
    expect(rateLimit(b, 1, 60_000).ok).toBe(true);
    resetRateLimit(a);
    expect(rateLimit(a, 1, 60_000).ok).toBe(true);
  });
  it("reads the first X-Forwarded-For address", () => {
    expect(clientIp(new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" }))).toBe("203.0.113.9");
    expect(clientIp(new Headers({ "x-real-ip": "198.51.100.4" }))).toBe("198.51.100.4");
    expect(clientIp(new Headers())).toBe("unknown");
  });
});

describe("password rules", () => {
  it("rejects short, common, repeated and letter-only passwords", () => {
    expect(passwordProblem("short1")).toMatch(/at least/);
    expect(passwordProblem("password123")).toMatch(/too common/);
    expect(passwordProblem("aaaaaaaaaaaa")).toMatch(/repeat/);
    expect(passwordProblem("onlyletters")).toMatch(/Mix letters and numbers/);
    expect(passwordProblem("x".repeat(MAX_PASSWORD_LENGTH + 1))).toMatch(/at most/);
  });
  it("rejects passwords containing the username or email name", () => {
    expect(passwordProblem("vishal2026rocks", { username: "vishal" })).toMatch(/username or email/);
    expect(passwordProblem("asharao-9931x", { email: "asharao@example.com" })).toMatch(/username or email/);
  });
  it("accepts good passwords and long passphrases", () => {
    expect(passwordProblem("tiger-lamp-77-north")).toBeNull();
    expect(passwordProblem("correct horse battery staple")).toBeNull();
  });
  it("scores strength from 0 to 4", () => {
    expect(passwordStrength("")).toBe(0);
    expect(passwordStrength("password123")).toBeLessThanOrEqual(1);
    expect(passwordStrength("Tiger-Lamp-77-North")).toBe(4);
  });
});

describe("password hashing", () => {
  it("verifies the right password and rejects others", async () => {
    const h = await hashPassword("tiger-lamp-77-north");
    expect(h).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
    expect(await verifyPassword("tiger-lamp-77-north", h)).toBe(true);
    expect(await verifyPassword("tiger-lamp-77-nortH", h)).toBe(false);
  });
  it("refuses over-long input without hashing it, and fakeVerify always fails", async () => {
    const h = await hashPassword("tiger-lamp-77-north");
    expect(await verifyPassword("x".repeat(10_000), h)).toBe(false);
    expect(await fakeVerify("anything")).toBe(false);
  });
});
