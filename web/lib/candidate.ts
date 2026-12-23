import type { CandidateConstraints } from "@core/jobs/fit";
import type { UserProfile } from "./user-store";

/** What the deal-breaker gates need to know about the user, from their profile. */
export function candidateConstraints(profile: UserProfile): CandidateConstraints {
  return {
    workAuthorization: profile.apply.workAuthorization,
    languages: profile.apply.languages
      .split(/[,;/]| and /)
      .map((l) => l.replace(/\(.*?\)/g, "").trim())
      .filter(Boolean),
    relocate: profile.apply.relocate,
    workModes: profile.workModes,
  };
}
