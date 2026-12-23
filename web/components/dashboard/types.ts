import type { JobPosting } from "@core/jobs/fit";
import type { analyzeJobFit } from "@core/jobs/fit";

export interface LoadedJob extends JobPosting {
  id: string;
  source: string;
  location?: string;
  salary?: string;
  postedAt?: string;
  addedAt?: number;
  /** Direct link to the application form, when known. */
  applyUrl?: string;
  /** "direct": the employer's own form (Greenhouse/Lever/Ashby), no job-board login. */
  applyType?: "direct" | "board";
  fit?: ReturnType<typeof analyzeJobFit>;
  /** Set when the posting contains hidden or AI-directed text. */
  integrityWarning?: string | null;
}

export type Tab = "overview" | "pipeline" | "resumes" | "jobs" | "tracker" | "prep" | "profile" | "history";
