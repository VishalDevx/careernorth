/**
 * Password rules shared by the sign-up form (live feedback) and the server
 * (the real check). No Node APIs here so the browser can import it.
 */

/** Longer inputs are refused before hashing so nobody can make the server hash megabytes. */
export const MAX_PASSWORD_LENGTH = 128;
export const MIN_PASSWORD_LENGTH = 10;

const COMMON = new Set([
  "password", "password1", "password12", "password123", "password1234", "passw0rd", "qwerty", "qwerty123",
  "qwertyuiop", "1234567890", "12345678", "123456789", "11111111", "iloveyou", "letmein", "welcome1",
  "admin123", "abc12345", "monkey123", "dragon123", "sunshine1", "football1", "baseball1", "careernorth",
  "india123", "india@123", "welcome@123", "pass@123", "admin@123", "qwerty@123",
]);

/**
 * Returns a message when the password is too weak, otherwise null.
 * Rules: 10-128 characters, a letter and a digit (or 16+ characters, i.e. a
 * passphrase), not a well-known password, not built from the username or email.
 */
export function passwordProblem(password: string, ctx: { username?: string; email?: string } = {}): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) return `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
  if (password.length > MAX_PASSWORD_LENGTH) return `Use at most ${MAX_PASSWORD_LENGTH} characters.`;
  const lower = password.toLowerCase();
  if (COMMON.has(lower)) return "That password is too common. Pick something only you would use.";
  if (/^(.)\1+$/.test(password)) return "Don't repeat a single character.";
  if (password.length < 16 && !(/[a-z]/i.test(password) && /\d/.test(password))) {
    return "Mix letters and numbers, or use a longer passphrase (16+ characters).";
  }
  const parts = [ctx.username, ctx.email?.split("@")[0]].filter((p): p is string => Boolean(p && p.length >= 4));
  if (parts.some((p) => lower.includes(p.toLowerCase()))) return "Don't put your username or email in your password.";
  return null;
}

/** 0-4 for the strength meter. 0-1 weak, 2 fair, 3 good, 4 strong. */
export function passwordStrength(password: string): number {
  if (!password) return 0;
  let score = 0;
  if (password.length >= MIN_PASSWORD_LENGTH) score++;
  if (password.length >= 14) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password) && /[^a-z0-9]/i.test(password)) score++;
  if (passwordProblem(password)) score = Math.min(score, 1);
  return score;
}
