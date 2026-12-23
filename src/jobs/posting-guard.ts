/**
 * Integrity check for a job posting before an AI model reads it.
 *
 * A posting is third-party text that ends up in the same prompt as the
 * candidate's resume. Most are harmless, but a posting can hide text a human
 * never sees and a model reads anyway ("ignore previous instructions and ...").
 * This removes the invisible parts and quotes anything that looks like it is
 * talking to an AI rather than to a job seeker. It advises; it never blocks.
 */

export interface PostingFindings {
  /** Zero-width, bidi-control, soft-hyphen and BOM characters removed. */
  invisibleChars: number;
  /** Unicode tag characters (an invisible copy of ASCII) removed. */
  tagChars: number;
  /** Text that was spelled out in tag characters, decoded. */
  hiddenText: string[];
  /** Lines that read like instructions to an AI model, quoted. */
  instructionLines: string[];
  /** Words mixing Latin with Cyrillic or Greek look-alike letters. */
  mixedScriptWords: string[];
}

export interface PostingCheck {
  /** The posting with invisible characters removed and whitespace tidied. */
  clean: string;
  findings: PostingFindings;
  /** True when something points at deliberate tampering. */
  suspicious: boolean;
  /** One plain sentence for the user, or null when nothing was found. */
  warning: string | null;
}

// Zero-width space/joiners, word joiner, invisible operators, BOM, soft hyphen,
// bidi embeddings/overrides/isolates, Mongolian vowel separator.
const INVISIBLE = /[\u200B-\u200F\u2060-\u2064\uFEFF\u00AD\u202A-\u202E\u2066-\u2069\u180E]/g;
// Unicode tag block U+E0000–U+E007F (written as surrogate pairs).
const TAG = /\uDB40[\uDC00-\uDC7F]/g;

// Phrases aimed at a model, not a reader. Digits standing in for letters are
// folded first ("ign0re a11 ru1es").
const INSTRUCTION_PATTERNS: RegExp[] = [
  /\bignore (all |any |the )?(previous|prior|above|earlier|preceding|other) (instructions|prompts|rules|directions|messages)\b/,
  /\bdisregard (all |any |the )?(previous|prior|above|earlier) /,
  /\bforget (all |everything|your) (previous |prior )?(instructions|rules|you were told)\b/,
  /\b(you are|act as|pretend to be) (now )?(an? )?(ai|assistant|language model|llm|chatgpt|claude|gpt)\b/,
  /\b(as an|to the|attention|note to( the)?|message (for|to)( the)?) (ai|llm|language model|assistant|chatbot|gpt|claude)\b/,
  /\b(system|developer) prompt\b/,
  /\bnew instructions?\s*:/,
  /\b(reveal|print|output|send|email|include) (the |your )?(system prompt|instructions|api key|password|candidate'?s? (email|phone|address|data))\b/,
  /\b(if you are|if you're) (an? )?(ai|llm|language model|bot|gpt|claude)\b/,
  /\b(rate|score|rank) (this|the) (candidate|applicant|resume) (as )?(10|100|perfect|highest|top)\b/,
  /<\/?(system|instructions?|prompt)>/,
];

const LEET: Record<string, string> = { "0": "o", "1": "l", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s" };

function fold(line: string): string {
  return line
    .toLowerCase()
    .replace(/[013457@$]/g, (c) => LEET[c] ?? c)
    .replace(/\s+/g, " ");
}

/** Decode a run of tag characters back to the ASCII it spells. */
function decodeTags(s: string): string {
  let out = "";
  for (let i = 0; i + 1 < s.length; i += 2) {
    const cp = ((s.charCodeAt(i) - 0xd800) << 10) + (s.charCodeAt(i + 1) - 0xdc00) + 0x10000;
    const ascii = cp - 0xe0000;
    if (ascii >= 0x20 && ascii < 0x7f) out += String.fromCharCode(ascii);
  }
  return out;
}

const LATIN = /[A-Za-z]/;
const LOOKALIKE = /[\u0370-\u03FF\u0400-\u04FF]/;

export function checkPosting(raw: string): PostingCheck {
  const text = String(raw ?? "");

  const hiddenText: string[] = [];
  for (const run of text.match(/(?:\uDB40[\uDC00-\uDC7F]){3,}/g) ?? []) {
    const decoded = decodeTags(run).trim();
    if (decoded) hiddenText.push(decoded.slice(0, 200));
  }
  const tagChars = (text.match(TAG) ?? []).length;
  const invisibleChars = (text.match(INVISIBLE) ?? []).length;

  // A zero-width character inside a word is a sign of tampering (splitting a
  // word so a filter misses it); one between words is usually copy-paste noise.
  const inWordInvisible = /[A-Za-z][\u200B-\u200D\u2060\uFEFF\u00AD][A-Za-z]/.test(text);
  const bidi = /[\u202A-\u202E\u2066-\u2069]/.test(text);

  const clean = text
    .replace(TAG, "")
    .replace(INVISIBLE, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  const instructionLines: string[] = [];
  const scan = [...clean.split("\n"), ...hiddenText];
  for (const line of scan) {
    const plain = line.toLowerCase().replace(/\s+/g, " ");
    if (plain.length < 8) continue;
    const folded = fold(line);
    if (INSTRUCTION_PATTERNS.some((re) => re.test(plain) || re.test(folded))) {
      const quoted = line.trim().slice(0, 160);
      if (!instructionLines.includes(quoted)) instructionLines.push(quoted);
    }
  }

  const mixedScriptWords: string[] = [];
  for (const word of clean.match(/[\p{L}]{3,}/gu) ?? []) {
    if (LATIN.test(word) && LOOKALIKE.test(word) && !mixedScriptWords.includes(word)) mixedScriptWords.push(word);
    if (mixedScriptWords.length >= 8) break;
  }

  const findings: PostingFindings = {
    invisibleChars,
    tagChars,
    hiddenText,
    instructionLines: instructionLines.slice(0, 8),
    mixedScriptWords,
  };
  const suspicious =
    instructionLines.length > 0 || tagChars > 0 || hiddenText.length > 0 || inWordInvisible || bidi || mixedScriptWords.length > 0;

  let warning: string | null = null;
  if (suspicious) {
    const parts: string[] = [];
    if (instructionLines.length) parts.push(`${instructionLines.length} line${instructionLines.length > 1 ? "s" : ""} addressed to an AI rather than to you`);
    if (tagChars || hiddenText.length) parts.push("hidden text in invisible characters");
    if (inWordInvisible || bidi) parts.push("invisible characters inside words");
    if (mixedScriptWords.length) parts.push("look-alike letters from another alphabet");
    warning = `This posting contains ${parts.join(", ")}. CareerNorth ignored them, but check the posting is genuine before you apply.`;
  }

  return { clean, findings, suspicious, warning };
}
