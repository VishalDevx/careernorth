import { profileDir } from "./profile";

const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

export interface LaunchProfileOptions {
  headless: boolean;
  viewport?: { width: number; height: number };
}

/**
 * Launch the persistent profile with automation fingerprints stripped so
 * Google/one-tap sign-in and other anti-bot checks don't block login:
 *  - drop the --enable-automation flag (sets navigator.webdriver)
 *  - disable AutomationControlled features
 *  - neutralize navigator.webdriver
 * Prefers a real installed Chrome channel when available (least likely to be
 * flagged), falling back to bundled Chromium.
 */
export async function launchProfile(opts: LaunchProfileOptions) {
  const { chromium } = await import("playwright");
  const base = {
    headless: opts.headless,
    viewport: opts.viewport,
    userAgent: UA,
    args: ["--disable-blink-features=AutomationControlled"],
    ignoreDefaultArgs: ["--enable-automation"] as string[],
  };
  let context;
  try {
    context = await chromium.launchPersistentContext(profileDir(), {
      ...base,
      channel: "chrome",
    });
  } catch {
    context = await chromium.launchPersistentContext(profileDir(), base);
  }
  await context.addInitScript(() => {
    Object.defineProperty(navigator, "webdriver", { get: () => undefined });
  });
  return context;
}
