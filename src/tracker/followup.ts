/**
 * Follow-ups and funnel numbers for tracked applications.
 *
 * An application that hears nothing for ten days is worth one short, polite
 * nudge, and at most two. One quiet for two months is effectively closed and
 * should stop cluttering the pipeline. These helpers decide which is which.
 */

export type Stage = "saved" | "applied" | "interview" | "offer" | "rejected";

export interface TrackedApplication {
  status: Stage;
  /** Last time anything changed on the entry (ms). */
  updatedAt: number;
  /** When it was marked applied (ms). */
  appliedAt?: number;
  /** Times a follow-up was sent (ms). */
  followUps?: number[];
}

const DAY = 24 * 60 * 60 * 1000;

export const FOLLOW_UP_AFTER_DAYS = 10;
export const MAX_FOLLOW_UPS = 2;
export const STALE_AFTER_DAYS = 60;

/** The most recent time the user heard from or wrote to the employer. */
export function lastContact(a: TrackedApplication): number {
  return Math.max(a.appliedAt ?? a.updatedAt, ...(a.followUps ?? []));
}

/** Whole days since the last contact. */
export function daysQuiet(a: TrackedApplication, now = Date.now()): number {
  return Math.max(0, Math.floor((now - lastContact(a)) / DAY));
}

/** Applied, quiet for long enough, and not chased too often already. */
export function followUpDue(a: TrackedApplication, now = Date.now(), afterDays = FOLLOW_UP_AFTER_DAYS): boolean {
  return (
    a.status === "applied" &&
    (a.followUps?.length ?? 0) < MAX_FOLLOW_UPS &&
    daysQuiet(a, now) >= afterDays &&
    daysQuiet(a, now) < STALE_AFTER_DAYS
  );
}

/** Applied and silent so long it's safe to close as "no reply". */
export function isStale(a: TrackedApplication, now = Date.now(), afterDays = STALE_AFTER_DAYS): boolean {
  return a.status === "applied" && daysQuiet(a, now) >= afterDays;
}

/** A short follow-up note in a plain, human register. */
export function followUpDraft(opts: {
  company?: string;
  role?: string;
  name?: string;
  appliedAt?: number;
  /** How many follow-ups were already sent. */
  sent?: number;
  now?: number;
}): string {
  const company = opts.company?.trim() || "your team";
  const role = opts.role?.trim() || "the open role";
  const when = opts.appliedAt ? describeWhen(opts.appliedAt, opts.now ?? Date.now()) : "recently";
  const sign = opts.name?.trim() || "";
  const second = (opts.sent ?? 0) >= 1;

  const body = second
    ? [
        `Hi,`,
        ``,
        `I'm following up once more on my application for ${role} at ${company}. I'm still very interested, and happy to share anything that would help, such as work samples or references.`,
        ``,
        `If the role has been filled, a quick note would be appreciated so I can close the loop on my side.`,
      ]
    : [
        `Hi,`,
        ``,
        `I applied for ${role} at ${company} ${when} and wanted to check in. The role is a strong match for what I've been working on, and I'd welcome the chance to talk.`,
        ``,
        `Is there anything else I can send to help with the review?`,
      ];
  return [...body, ``, `Thanks,`, sign].join("\n").trim();
}

function describeWhen(at: number, now: number): string {
  const days = Math.floor((now - at) / DAY);
  if (days < 7) return "earlier this week";
  if (days < 14) return "last week";
  if (days < 21) return "two weeks ago";
  return "a few weeks ago";
}

export interface Funnel {
  applied: number;
  interviews: number;
  offers: number;
  /** Share of sent applications that reached an interview, 0–100. */
  responseRate: number;
  /** Applications currently awaiting a reply. */
  waiting: number;
}

/**
 * Funnel counts. An entry counts at every stage it passed: an offer was also
 * an interview and an application. Rejections after an interview count as
 * interviews; we only know a rejection reached "applied".
 */
export function funnel(entries: Array<Pick<TrackedApplication, "status"> & { reachedInterview?: boolean }>): Funnel {
  let applied = 0;
  let interviews = 0;
  let offers = 0;
  let waiting = 0;
  for (const e of entries) {
    if (e.status === "saved") continue;
    applied++;
    if (e.status === "applied") waiting++;
    if (e.status === "interview" || e.status === "offer" || e.reachedInterview) interviews++;
    if (e.status === "offer") offers++;
  }
  return { applied, interviews, offers, waiting, responseRate: applied ? Math.round((interviews / applied) * 100) : 0 };
}
