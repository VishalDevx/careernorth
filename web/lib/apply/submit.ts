import type { JobPosting } from "@core/jobs/fit";
import { writeFileSync, unlinkSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { textToPdf } from "./pdf";
import { launchProfile } from "./launch";

export interface SubmitOptions {
  resumeText: string;
  coverLetter: string;
  /** Persistent Chromium profile dir (the user logs into platforms here once). */
  profileDir: string;
  /** Platform the job came from, for clearer messages. */
  source?: string;
  headless?: boolean;
  maxSteps?: number;
}

export interface SubmitResult {
  status: "applied" | "needs-review" | "failed";
  message: string;
  url: string;
  /** Last screenshot as base64 JPEG so the user can see what happened. */
  screenshot?: string;
}

type Page = import("playwright").Page;

const APPLY_TRIGGERS = [
  /easy apply/i,
  /quick apply/i,
  /apply now/i,
  /apply/i,
  /apply on company site/i,
];

async function clickButton(page: Page, re: RegExp): Promise<boolean> {
  const btns = page.locator("button");
  const count = await btns.count().catch(() => 0);
  for (let i = 0; i < count; i++) {
    const b = btns.nth(i);
    const visible = await b.isVisible().catch(() => false);
    if (!visible) continue;
    const text = ((await b.innerText().catch(() => "")) || "").trim();
    if (re.test(text)) {
      await b.click({ timeout: 4000 }).catch(() => {});
      return true;
    }
  }
  return false;
}

function looksLikeCoverLetter(meta: string): boolean {
  return /cover|letter|message|additional|note|note to recruiter|comment/i.test(meta);
}

async function fillTextAreas(page: Page, coverLetter: string): Promise<void> {
  const areas = page.locator("textarea");
  const count = await areas.count().catch(() => 0);
  for (let i = 0; i < count; i++) {
    const a = areas.nth(i);
    const visible = await a.isVisible().catch(() => false);
    if (!visible) continue;
    const name = ((await a.getAttribute("name").catch(() => "")) || "").toLowerCase();
    const id = ((await a.getAttribute("id").catch(() => "")) || "").toLowerCase();
    const ph = ((await a.getAttribute("placeholder").catch(() => "")) || "").toLowerCase();
    const label = ((await a.getAttribute("aria-label").catch(() => "")) || "").toLowerCase();
    const value = ((await a.inputValue().catch(() => "")) || "").trim();
    const meta = `${name} ${id} ${ph} ${label}`;
    if (value.length > 0) continue;
    if (looksLikeCoverLetter(meta)) {
      await a.fill(coverLetter.slice(0, 3000)).catch(() => {});
    } else if (count === 1) {
      // Single generic textarea — assume it's the cover-letter/message box.
      await a.fill(coverLetter.slice(0, 3000)).catch(() => {});
    }
  }
}

async function fillPersonalInputs(page: Page, opts: SubmitOptions): Promise<void> {
  const inputs = page.locator("input:not([type=file]):not([type=hidden])");
  const count = await inputs.count().catch(() => 0);
  for (let i = 0; i < count; i++) {
    const input = inputs.nth(i);
    const visible = await input.isVisible().catch(() => false);
    if (!visible) continue;
    const value = ((await input.inputValue().catch(() => "")) || "").trim();
    if (value) continue;
    const name = ((await input.getAttribute("name").catch(() => "")) || "").toLowerCase();
    const id = ((await input.getAttribute("id").catch(() => "")) || "").toLowerCase();
    const ph = ((await input.getAttribute("placeholder").catch(() => "")) || "").toLowerCase();
    const meta = `${name} ${id} ${ph}`;
    if (/email|e-?mail/i.test(meta)) {
      const email = opts.resumeText.match(/[\w.+-]+@[\w-]+\.[\w.]{2,}/)?.[0];
      if (email) await input.fill(email).catch(() => {});
    } else if (/phone|mobile|contact number/i.test(meta)) {
      const phone = opts.resumeText.match(/\+?\d[\d\s().-]{8,}\d/)?.[0];
      if (phone) await input.fill(phone).catch(() => {});
    }
  }
}

async function uploadResume(page: Page, resumeText: string): Promise<boolean> {
  const files = page.locator('input[type="file"]');
  const count = await files.count().catch(() => 0);
  if (count === 0) return false;
  const pdfPath = join(tmpdir(), `careernorth-resume-${Date.now()}.pdf`);
  writeFileSync(pdfPath, textToPdf(resumeText));
  let uploaded = false;
  for (let i = 0; i < count; i++) {
    const f = files.nth(i);
    const visible = await f.isVisible().catch(() => false);
    if (!visible) continue;
    const name = ((await f.getAttribute("name").catch(() => "")) || "").toLowerCase();
    const accept = ((await f.getAttribute("accept").catch(() => "")) || "").toLowerCase();
    const meta = `${name} ${accept}`;
    // Prefer a resume-looking field; otherwise use the first visible one.
    if (/resume|cv|attachment/i.test(meta) || i === 0) {
      try {
        await f.setInputFiles(pdfPath);
        uploaded = true;
      } catch {
        /* try next file input */
      }
    }
  }
  try {
    unlinkSync(pdfPath);
  } catch {
    /* ignore */
  }
  return uploaded;
}

async function snapshot(page: Page): Promise<string | undefined> {
  try {
    const buf = await page.screenshot({ type: "jpeg", quality: 50 });
    return buf.toString("base64");
  } catch {
    return undefined;
  }
}

/**
 * Best-effort automated application submission.
 * Opens the posting in a persistent logged-in profile, triggers the apply flow,
 * uploads the tailored resume, pastes the cover letter, and steps through the
 * form. Returns "applied" only when a final submit button was pressed;
 * otherwise "needs-review" so the user can finish the form.
 */
export async function submitApplication(
  job: JobPosting,
  options: SubmitOptions,
): Promise<SubmitResult> {
  const maxSteps = options.maxSteps ?? 8;
  const url = job.url ?? "";

  const context = await launchProfile({
    headless: options.headless ?? true,
    viewport: { width: 1366, height: 900 },
  });
  try {
    const page = context.pages()[0] ?? (await context.newPage());
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.waitForTimeout(2500);

    const hasLogin = await page.locator('input[type="password"]').count().catch(() => 0);
    if (hasLogin > 0 || /login|signin/i.test(page.url())) {
      const source = options.source ?? "this platform";
      return {
        status: "needs-review",
        message: `Not signed in on ${source} — click its Connect button in the Auto Apply tab, sign in, then re-run.`,
        url: page.url(),
        screenshot: await snapshot(page),
      };
    }

    // 1. Open the apply flow.
    let clicked = false;
    for (const trigger of APPLY_TRIGGERS) {
      if (await clickButton(page, trigger)) {
        clicked = true;
        break;
      }
    }
    if (!clicked) {
      return {
        status: "needs-review",
        message: "Could not find an apply button on this posting.",
        url: page.url(),
        screenshot: await snapshot(page),
      };
    }
    await page.waitForTimeout(1800);

    // 2. Step through the form.
    let finalSubmit = false;
    for (let step = 0; step < maxSteps; step++) {
      await fillTextAreas(page, options.coverLetter);
      await fillPersonalInputs(page, options);
      await uploadResume(page, options.resumeText);

      const bodyText = ((await page.evaluate(() => document.body.innerText)) || "")
        .replace(/\s+/g, " ")
        .trim();
      const success = /(application submitted|you applied|applied successfully|application sent|we received your application)/i.test(bodyText);
      if (success) {
        return {
          status: "applied",
          message: "Application submitted.",
          url: page.url(),
          screenshot: await snapshot(page),
        };
      }

      const didFinal = await clickButton(
        page,
        /(submit application|submit|send application|send|finish|complete application|apply)$/i,
      );
      if (didFinal) {
        await page.waitForTimeout(1800);
        finalSubmit = true;
        const after = ((await page.evaluate(() => document.body.innerText)) || "")
          .replace(/\s+/g, " ")
          .trim();
        if (/(application submitted|you applied|applied successfully|application sent|we received your application)/i.test(after)) {
          return {
            status: "applied",
            message: "Application submitted.",
            url: page.url(),
            screenshot: await snapshot(page),
          };
        }
        break;
      }

      const advanced = await clickButton(page, /(next|continue|review|upload resume|review application)$/i);
      if (!advanced) break;
      await page.waitForTimeout(1200);
    }

    if (finalSubmit) {
      return {
        status: "applied",
        message: "Pressed final submit on the application form.",
        url: page.url(),
        screenshot: await snapshot(page),
      };
    }
    return {
      status: "needs-review",
      message: "Reached the end of the flow but couldn't confirm submission — finish it manually.",
      url: page.url(),
      screenshot: await snapshot(page),
    };
  } catch (err) {
    return {
      status: "failed",
      message: err instanceof Error ? err.message : "Automation failed.",
      url,
    };
  } finally {
    await context.close().catch(() => {});
  }
}
