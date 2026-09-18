import { homedir } from "node:os";
import { join } from "node:path";

/** Persistent Chromium profile used by discovery, submission and the connect flow. */
export function profileDir(): string {
  return join(homedir(), ".careernorth", "playwright-profile");
}
