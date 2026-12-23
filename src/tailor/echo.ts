/**
 * Echo check: find sentences an application copied from the job posting.
 *
 * Recruiters notice their own sentences handed back to them, and it reads as
 * generated from the posting. Exact keywords (tools, the job title, named
 * skills) should be reused for ATS matching; runs of five or more of the
 * posting's own words should not. This finds those runs so they can be
 * rewritten in the candidate's voice.
 */

export interface EchoHit {
  /** The copied words, as they appear in the draft. */
  text: string;
  /** Number of words in the copied run. */
  words: number;
}

// Words that carry no content of the posting: a run made only of these and
// generic phrasing ("work closely with the team") isn't a lift.
const FILLER = new Set(
  (
    "a an the and or but of to in on at for with by from as is are was were be been being it its this that these those " +
    "i we you they he she our your their my me us them who which what when where how will would can could should may " +
    "have has had do does did not no so if then than also into about over under across within through per via up out " +
    "work working closely team teams role position job company opportunity experience years year strong ability"
  ).split(" "),
);

function tokens(text: string): { word: string; start: number; end: number }[] {
  const out: { word: string; start: number; end: number }[] = [];
  const re = /[\p{L}\p{N}][\p{L}\p{N}+#.'’-]*/gu;
  for (const m of text.matchAll(re)) {
    const word = m[0].toLowerCase().replace(/[’']/g, "'").replace(/[.'-]+$/, "");
    out.push({ word, start: m.index ?? 0, end: (m.index ?? 0) + m[0].length });
  }
  return out;
}

/**
 * Runs of `minWords`+ consecutive words shared between `draft` and `posting`.
 * Overlapping matches are merged into one longest run. Text inside quotation
 * marks in the draft is skipped: quoting the posting openly is fine.
 */
export function findEchoes(draft: string, posting: string, minWords = 5): EchoHit[] {
  const quoted = new Set<number>();
  for (const m of draft.matchAll(/["“][^"”]{0,300}["”]/g)) {
    for (let i = m.index ?? 0; i < (m.index ?? 0) + m[0].length; i++) quoted.add(i);
  }

  const d = tokens(draft);
  const p = tokens(posting).map((t) => t.word);
  if (d.length < minWords || p.length < minWords) return [];

  const grams = new Set<string>();
  for (let i = 0; i + minWords <= p.length; i++) grams.add(p.slice(i, i + minWords).join(" "));

  // Mark every draft word covered by a shared n-gram.
  const covered = new Array<boolean>(d.length).fill(false);
  for (let i = 0; i + minWords <= d.length; i++) {
    const window = d.slice(i, i + minWords);
    if (window.some((t) => quoted.has(t.start))) continue;
    if (grams.has(window.map((t) => t.word).join(" "))) {
      for (let k = i; k < i + minWords; k++) covered[k] = true;
    }
  }

  const hits: EchoHit[] = [];
  for (let i = 0; i < d.length; ) {
    if (!covered[i]) {
      i++;
      continue;
    }
    let j = i;
    while (j + 1 < d.length && covered[j + 1]) j++;
    const run = d.slice(i, j + 1);
    const content = run.filter((t) => !FILLER.has(t.word)).length;
    if (content >= 2) {
      hits.push({ text: draft.slice(run[0].start, run[run.length - 1].end), words: run.length });
    }
    i = j + 1;
  }
  return hits;
}
