import type { JobPosting } from "@core/jobs/fit";
import type { analyzeJobFit } from "@core/jobs/fit";

export interface LoadedJob extends JobPosting {
  id: string;
  source: string;
  fit?: ReturnType<typeof analyzeJobFit>;
}

export type Tab = "overview" | "pipeline" | "resumes" | "jobs" | "tracker" | "prep" | "profile" | "history" | "apply";
