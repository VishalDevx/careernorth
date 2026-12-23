import { randomBytes, scrypt, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { MAX_PASSWORD_LENGTH } from "./password-rules";

const scryptAsync = promisify(scrypt);

const KEY_LEN = 64;

export { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH, passwordProblem, passwordStrength } from "./password-rules";

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const hash = (await scryptAsync(password, salt, KEY_LEN)) as Buffer;
  return `${salt}:${hash.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  if (password.length > MAX_PASSWORD_LENGTH) return false;
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = (await scryptAsync(password, salt, KEY_LEN)) as Buffer;
  const expected = Buffer.from(hash, "hex");
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

// A real hash of a random value, so "no such user" takes as long as "wrong password".
const DUMMY_HASH = hashPassword(randomBytes(12).toString("hex"));

/** Spend the same time as a real check, then fail. Stops account discovery by timing. */
export async function fakeVerify(password: string): Promise<false> {
  await verifyPassword(password.slice(0, MAX_PASSWORD_LENGTH), await DUMMY_HASH);
  return false;
}

