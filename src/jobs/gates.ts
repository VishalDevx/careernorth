/**
 * Hard deal-breakers in a job posting, checked before the fit score matters.
 *
 * A 90% skills match is worthless if the role needs a citizenship you don't
 * have, a security clearance, or a language you don't speak. Each gate quotes
 * the posting's own words so the user can judge it, because these phrases vary
 * and the user may know something about their status the profile doesn't.
 *
 * Verdicts:
 *  - "fail": the posting rules the candidate out, given what the profile says.
 *  - "flag": a possible deal-breaker the profile can't settle; check it.
 * Silence in the posting is not permission, but it is not a gate either.
 */

export type GateKind = "citizenship" | "sponsorship" | "clearance" | "language" | "relocation" | "onsite";

export interface Gate {
  kind: GateKind;
  verdict: "fail" | "flag";
  /** The posting's own words, trimmed. */
  quote: string;
  /** One plain sentence explaining the verdict. */
  reason: string;
}

export interface CandidateConstraints {
  /** Free text, e.g. "US citizen", "Indian citizen, needs visa sponsorship for the US". */
  workAuthorization?: string;
  /** Languages the candidate works in, e.g. ["English", "Hindi"]. */
  languages?: string[];
  /** Whether the candidate will relocate. */
  relocate?: "yes" | "no" | "depends";
  /** Work modes the candidate accepts. */
  workModes?: ("remote" | "hybrid" | "onsite")[];
}

const LANGUAGES = [
  "english", "german", "french", "spanish", "portuguese", "italian", "dutch", "danish", "swedish", "norwegian",
  "finnish", "polish", "czech", "russian", "ukrainian", "turkish", "arabic", "hebrew", "hindi", "bengali",
  "tamil", "telugu", "marathi", "kannada", "malayalam", "gujarati", "punjabi", "urdu", "mandarin", "chinese",
  "cantonese", "japanese", "korean", "vietnamese", "thai", "indonesian", "malay", "greek", "romanian", "hungarian",
];

/** Sentence around a match, so the quote reads on its own. */
function quoteAround(text: string, index: number, length: number): string {
  const start = Math.max(text.lastIndexOf(".", index) + 1, text.lastIndexOf("\n", index) + 1, index - 140);
  let end = text.length;
  for (const stop of [".", "\n"]) {
    const at = text.indexOf(stop, index + length);
    if (at !== -1) end = Math.min(end, at + 1);
  }
  end = Math.min(end, index + length + 140);
  return text.slice(start, end).replace(/\s+/g, " ").trim();
}

function find(text: string, re: RegExp): string | null {
  const m = re.exec(text);
  return m ? quoteAround(text, m.index, m[0].length) : null;
}

function needsSponsorship(auth: string): boolean | null {
  const a = auth.toLowerCase();
  if (!a.trim()) return null;
  if (/\b(no|not|without|don'?t|do not|never)\b[^.]{0,30}\bsponsor/.test(a)) return false;
  if (/\b(need|needs|require|requires|requiring|will need)\b[^.]{0,30}\b(sponsor|visa)/.test(a)) return true;
  // Citizenship alone doesn't settle it: an Indian citizen still needs a visa
  // for a job in Berlin. Only an explicit statement does.
  return null;
}

function isCitizenOrPR(auth: string): boolean | null {
  const a = auth.toLowerCase();
  if (!a.trim()) return null;
  if (/\b(citizen|permanent resident|green card|pr holder|settled status|indefinite leave)\b/.test(a)) return true;
  if (/\b(visa|permit|sponsor|h-?1b|opt|cpt|student)\b/.test(a)) return false;
  return null;
}

export function checkGates(description: string, candidate: CandidateConstraints = {}): Gate[] {
  const text = String(description ?? "");
  const gates: Gate[] = [];
  const auth = candidate.workAuthorization ?? "";

  // Citizenship / permanent residency.
  const citizenship = find(
    text,
    /\b(must be (a |an )?(u\.?s\.?|uk|eu|[a-z]+n) citizen|(citizenship|permanent residency|permanent resident status) (is )?required|requires? (u\.?s\.? )?citizenship|only (citizens|permanent residents)|must hold (u\.?s\.? )?citizenship|citizens? (or|and) permanent residents? only)/i,
  );
  if (citizenship) {
    const ok = isCitizenOrPR(auth);
    gates.push({
      kind: "citizenship",
      verdict: ok === false ? "fail" : "flag",
      quote: citizenship,
      reason:
        ok === false
          ? "The role requires citizenship or permanent residency, and your work authorization says you hold a visa or permit."
          : "The role requires citizenship or permanent residency. Check it applies to you for this country.",
    });
  }

  // Visa sponsorship.
  const noSponsor = find(
    text,
    /\b((unable|not able|cannot|can'?t|won'?t|will not|do not|don'?t|does not|doesn'?t) (to )?(offer |provide )?(visa )?sponsor(ship)?|no (visa )?sponsorship|without (the need for )?(visa )?sponsorship|sponsorship (is )?not (available|offered|provided))/i,
  );
  if (noSponsor) {
    const needs = needsSponsorship(auth);
    if (needs !== false) {
      gates.push({
        kind: "sponsorship",
        verdict: needs ? "fail" : "flag",
        quote: noSponsor,
        reason: needs
          ? "The employer won't sponsor a visa, and your profile says you need one."
          : "The employer won't sponsor a visa. Add your work authorization in Profile to settle this automatically.",
      });
    }
  }

  // Security clearance (normally gated on citizenship).
  const clearance = find(
    text,
    /\b((active|current|secret|top secret|ts\/sci|dv|sc|baseline|nv1|nv2)[ -]?(security )?clearance|security clearance (is )?(required|needed)|(must|able to) (hold|obtain) (a |an )?(security )?clearance|clearance required)/i,
  );
  if (clearance) {
    gates.push({
      kind: "clearance",
      verdict: "flag",
      quote: clearance,
      reason: "The role needs a security clearance, which usually depends on citizenship. Check you qualify.",
    });
  }

  // Language requirements for the job itself.
  const spoken = new Set((candidate.languages ?? []).map((l) => l.trim().toLowerCase()).filter(Boolean));
  if (spoken.has("chinese")) spoken.add("mandarin");
  if (spoken.has("mandarin")) spoken.add("chinese");
  const langRe = new RegExp(
    `\\b(fluent|fluency in|native|business[- ]level|professional(?: working)? proficiency in|proficient in|excellent|strong|written and spoken|spoken and written|c1|c2)\\s+(?:(?:and|or|,)?\\s*(?:written|spoken|verbal|command of|knowledge of)\\s*)*(${LANGUAGES.join("|")})\\b|\\b(${LANGUAGES.join("|")})\\s+(?:is\\s+)?(?:required|mandatory|a must|essential|\\(c1\\)|\\(c2\\)|\\(native\\)|\\(fluent\\))`,
    "gi",
  );
  const seenLang = new Set<string>();
  for (const m of text.matchAll(langRe)) {
    const lang = (m[2] ?? m[3] ?? "").toLowerCase();
    if (!lang || seenLang.has(lang)) continue;
    seenLang.add(lang);
    // A bare "strong English" in an English posting is near-universal; only
    // gate it when the candidate told us their languages.
    if (spoken.size === 0) {
      if (lang === "english") continue;
      gates.push({
        kind: "language",
        verdict: "flag",
        quote: quoteAround(text, m.index ?? 0, m[0].length),
        reason: `The role asks for ${cap(lang)}. Add the languages you speak in Profile to check this automatically.`,
      });
    } else if (!spoken.has(lang)) {
      gates.push({
        kind: "language",
        verdict: "fail",
        quote: quoteAround(text, m.index ?? 0, m[0].length),
        reason: `The role needs ${cap(lang)}, which isn't in your languages.`,
      });
    }
  }

  // Relocation.
  const relocation = find(text, /\b(must (be willing to |be able to )?relocate|relocation (is )?required|required to relocate)\b/i);
  if (relocation && candidate.relocate !== "yes") {
    gates.push({
      kind: "relocation",
      verdict: candidate.relocate === "no" ? "fail" : "flag",
      quote: relocation,
      reason: candidate.relocate === "no" ? "The role requires relocating, and you said you won't relocate." : "The role requires relocating.",
    });
  }

  // On-site only, when the candidate only wants remote.
  const modes = candidate.workModes ?? [];
  if (modes.length === 1 && modes[0] === "remote") {
    const onsite = find(text, /\b(this (role|position|job) is (fully |100% )?(on-?site|in-?office|office-based)|(fully|100%) (on-?site|in-?office)|no remote|not (a )?remote|(5|five) days (a week )?in (the )?office)\b/i);
    if (onsite) {
      gates.push({ kind: "onsite", verdict: "fail", quote: onsite, reason: "The role is on-site, and you're looking for remote work only." });
    }
  }

  return gates;
}

function cap(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
