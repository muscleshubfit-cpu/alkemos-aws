/**
 * src/lib/blog-post-edit-gates.ts — the S4 DETERMINISTIC POST-EDIT
 * GATES (CONTENT-QUALITY-PIPELINE-REDESIGN, owner order 2026-12-25).
 *
 * WHAT THIS IS: stage 4 of the four-stage content pipeline — a
 * zero-token, zero-network comparison of the PRE-EDIT draft against
 * the POST-EDIT final that runs at the end of P4 (inside
 * /api/cron/blog/p4-review) and is re-verified at P5 (defense in
 * depth, same functions — no fork). A violation REJECTS the edited
 * version: the p4-review route emits the closed-set rerunTarget
 * contract (blog-repair-target) with the measured violations as the
 * repair directive — the REPAIR LOOP LAW's exact pattern.
 *
 * WHY IT EXISTS (the task's premise, measured): the review pass is a
 * full-article re-emission — historically its removal-biased laws
 * (FACT GUARD's «remove unverifiable statistics», point-editing's
 * trims) could silently strip the article's numbers, citations,
 * examples and sections while every structural P5 gate stayed green
 * (the 2026-12-24 case: a 0-citation, 0-worked-example article
 * passed G1-G6 intact). S4 measures the DELTA the structural battery
 * cannot see.
 *
 * WHAT IT CHECKS (all deterministic, false-positive-calibrated):
 *   1. NUMBER PRESERVATION: every DISTINCT number in the draft's
 *      prose (markdown-link URLs stripped — URL digits are link
 *      hygiene, not prose information) must survive into the final.
 *      Distinct-set, not counts: polishing a duplicated advice
 *      sentence legitimately drops the second occurrence of a number
 *      while the value itself stays somewhere in the article.
 *   2. CITATION PRESERVATION: every authority-domain URL cited in
 *      the draft must still be cited in the final (the review ADDS
 *      citations; it may not drop them).
 *   3. HEADING PRESERVATION: the final keeps every draft H2 (the
 *      P4 instruction-10 law, now measured) and covers the outline
 *      (ART-15 helper, reused).
 *   4. OVER-ABBREVIATION: the final's body prose (FAQ section
 *      excluded on BOTH sides) must stay ≥ 85% of the draft's net of
 *      legitimate polish — below that is a condensation pass, not a
 *      polish pass. Word count is ONE input here, never the metric:
 *      it rides only next to the information-preservation families.
 *   5. NUMBER-DENSITY COLLAPSE: a final carrying < 50% of the
 *      draft's distinct prose numbers (draft had ≥ 6) is the
 *      thin-rewrite signature — caught even when word count passes.
 *   6. REPETITION (ADVISORY by doctrine): any single 8-gram repeated
 *      ≥4 times in the final body is MEASURED and SURFACED, never a
 *      blocking gate — the D-1 promotion law (plan §9.4: no detector
 *      becomes a blocking gate before a measured zero-false-positive
 *      baseline) applies: the in-article 8-gram family has never been
 *      baselined on real published content, so it reports. Promotion
 *      to blocking awaits that measurement (the same path the
 *      doc-narration family took).
 *
 * HONEST LIMITS: prose rephrasing that legitimately removes a number
 * by rewriting the sentence around it is (deliberately) flagged —
 * under this redesign a number-bearing fact is information, and
 * polishing must rephrase AROUND it, not over it. The FAQ safety net
 * (ensureFaqSection) and P4's link additions may ADD numbers —
 * additions are never violations, only deletions are.
 */

import { countProseWords } from "./blog-word-count";
import { outlineCoverageViolations } from "./blog-quality-gates";
import { isAuthorityUrl, parseNum } from "./blog-science-review";

export type PostEditLang = "en" | "ar";

/** Strip the trailing FAQ section (both languages' headings) — S4
 *  compares BODY prose; the FAQ section is measured separately at
 *  publish (G3). */
export function stripFaqSectionBody(md: string): string {
  const cut = md.search(
    /^##[ \t]+(?:الأسئلة الشائعة|Frequently Asked Questions|FAQ)[^\n]*$/m,
  );
  return cut === -1 ? md : md.slice(0, cut);
}

/** Markdown-link URLs removed (anchor text KEPT — anchors are prose):
 *  `[text](url)` → `[text]()` — so URL path digits (citation link
 *  rewrites are a legitimate P4/link-verify function) never count as
 *  prose information. */
export function stripLinkUrls(md: string): string {
  return md.replace(/\]\([^)\s]*\)/g, "]()");
}

/** Distinct prose numbers (URLs stripped, Arabic-Indic digits
 *  normalized, thousands separators and decimal marks folded via
 *  parseNum) as a Set — the preservation contract's unit. Normalizing
 *  the VALUE (not the raw token) means «2,700» in the draft and
 *  «2700» in the final count as the SAME number — formatting is not
 *  information. */
export function distinctProseNumbers(md: string): Set<string> {
  const set = new Set<string>();
  const stripped = stripLinkUrls(stripFaqSectionBody(md));
  for (const m of stripped.matchAll(/-?\d[\d.,٪%]*/g)) {
    const v = parseNum(m[0].replace(/[٪%]$/, ""));
    if (v !== null && Number.isFinite(v)) set.add(String(v));
  }
  return set;
}

function h2Headings(md: string): string[] {
  return [...md.matchAll(/^##[ \t]+(.+)$/gm)].map((m) => m[1].trim()).filter(Boolean);
}

/** The 8-gram repetition scan (family 6) — returns any 8-gram that
 *  occurs ≥4 times in the final body (a generous ceiling: normal
 *  prose with answer-first repetition rarely exceeds 2). */
export function findRepeatedShingles(body: string, shingle = 8, ceiling = 4): string[] {
  const words = body
    .replace(/\]\([^)\s]*\)/g, "]()")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .split(/\s+/)
    .filter(Boolean);
  const counts = new Map<string, number>();
  for (let i = 0; i + shingle <= words.length; i++) {
    const key = words.slice(i, i + shingle).join(" ");
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [...counts.entries()].filter(([, n]) => n >= ceiling).map(([k]) => k);
}

export interface PostEditMetrics {
  draftProseWords: number;
  finalProseWords: number;
  draftDistinctNumbers: number;
  finalDistinctNumbers: number;
  draftAuthorityCitations: number;
  finalAuthorityCitations: number;
  draftH2: number;
  finalH2: number;
}

export interface PostEditGateResult {
  violations: string[];
  advisories: string[];
  metrics: PostEditMetrics;
}

/** The over-abbreviation net floor — polish may trim repetition and
 *  filler, but the final body must keep ≥85% of the draft's prose
 *  net (and the publish floor is enforced separately at P5/G1). */
export const POLISH_NET_WORD_FLOOR_RATIO = 0.85;

/** The number-density collapse line — a final with < 50% of the
 *  draft's distinct prose numbers (when the draft carried ≥ 6) is a
 *  thin rewrite. */
export const NUMBER_DENSITY_FLOOR_RATIO = 0.5;
export const NUMBER_DENSITY_MIN_DRAFT = 6;

export function runPostEditGates(args: {
  lang: PostEditLang;
  draftMd: string;
  finalMd: string;
  outlineHeadings?: string[];
}): PostEditGateResult {
  const { draftMd, finalMd, outlineHeadings } = args;
  const violations: string[] = [];
  const advisories: string[] = [];

  const draftBody = stripFaqSectionBody(draftMd);
  const finalBody = stripFaqSectionBody(finalMd);

  // Family 1 — number preservation (distinct-set, URLs stripped).
  const draftNums = distinctProseNumbers(draftMd);
  const finalNums = distinctProseNumbers(finalMd);
  const lostNumbers = [...draftNums].filter((n) => !finalNums.has(n));
  if (lostNumbers.length > 0) {
    violations.push(
      `information loss: ${lostNumbers.length} distinct number(s) from the draft vanished from the final: ${lostNumbers.slice(0, 8).join(", ")}${lostNumbers.length > 8 ? " …" : ""} — polish rephrases around numbers, never over them`,
    );
  }

  // Family 2 — citation preservation.
  const draftCitations = new Set(
    [...draftMd.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)]
      .map((m) => m[1])
      .filter(isAuthorityUrl),
  );
  const finalCitations = new Set(
    [...finalMd.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)]
      .map((m) => m[1])
      .filter(isAuthorityUrl),
  );
  const lostCitations = [...draftCitations].filter((u) => !finalCitations.has(u));
  if (lostCitations.length > 0) {
    violations.push(
      `citation stripping: ${lostCitations.length} authority citation(s) from the draft no longer appear: ${lostCitations.slice(0, 3).join(", ")} — restore them (the review may add citations, never drop them)`,
    );
  }

  // Family 3 — heading preservation + outline coverage.
  const draftH2 = h2Headings(draftBody);
  const finalH2 = h2Headings(finalBody);
  if (finalH2.length < draftH2.length) {
    violations.push(
      `structure loss: the draft carried ${draftH2.length} H2 sections, the final carries ${finalH2.length} — polish never drops a section`,
    );
  }
  if (outlineHeadings && outlineHeadings.length > 0) {
    violations.push(...outlineCoverageViolations(outlineHeadings, finalBody));
  }

  // Family 4 — over-abbreviation (net body prose, FAQ excluded both
  // sides; word count is ONE input beside the info-loss families —
  // never the metric, per the redesign's gate law).
  const draftProse = countProseWords(draftBody);
  const finalProse = countProseWords(finalBody);
  if (draftProse > 0 && finalProse < POLISH_NET_WORD_FLOOR_RATIO * draftProse) {
    violations.push(
      `over-abbreviation: final body prose is ${Math.round((finalProse / draftProse) * 100)}% of the draft (${finalProse} vs ${draftProse} words — below the ${Math.round(POLISH_NET_WORD_FLOOR_RATIO * 100)}% polish floor): this was a condensation pass, not a polish pass`,
    );
  }

  // Family 5 — number-density collapse.
  if (draftNums.size >= NUMBER_DENSITY_MIN_DRAFT && finalNums.size < NUMBER_DENSITY_FLOOR_RATIO * draftNums.size) {
    violations.push(
      `number-density collapse: the draft carried ${draftNums.size} distinct prose numbers, the final carries ${finalNums.size} (< ${Math.round(NUMBER_DENSITY_FLOOR_RATIO * 100)}%) — the article's specificity was stripped`,
    );
  }

  // Family 6 — in-article repetition (ADVISORY — see the module
  // header: the D-1 promotion law; measured and surfaced, never a
  // blocking gate before a zero-false-positive baseline exists).
  const repeated = findRepeatedShingles(finalBody);
  if (repeated.length > 0) {
    advisories.push(
      `repetition measured: ${repeated.length} 8-gram phrase(s) repeated ≥4 times (e.g. "${repeated[0].slice(0, 60)}…") — merge duplicated advice instead of repeating it`,
    );
  }

  if (finalCitations.size === 0) {
    advisories.push("final carries no authority citation — P5's G4 floor will reject unless one is placed");
  }

  return {
    violations: [...new Set(violations)],
    advisories,
    metrics: {
      draftProseWords: draftProse,
      finalProseWords: finalProse,
      draftDistinctNumbers: draftNums.size,
      finalDistinctNumbers: finalNums.size,
      draftAuthorityCitations: draftCitations.size,
      finalAuthorityCitations: finalCitations.size,
      draftH2: draftH2.length,
      finalH2: finalH2.length,
    },
  };
}

/* ── REPAIR-FIRST: best-attempt retention (owner order ────────────
 * 2026-12-25 — CONTENT-QUALITY-REPAIR-FIRST): an S4 rejection never
 * throws the polished version away. The p4-review route persists
 * every polish attempt (markdown + violations + metrics) into the
 * queue bundle; when repair cycles exhaust, the BEST attempt — not
 * the last — is the row's retained work product for human review
 * («احتفظ بالنسخة الأفضل من المسودة ولا تستبدل محتوى جيدًا بإصلاح
 * أسوأ»). Best = fewest S4 violations, then the most distinct numbers
 * preserved, then the most body prose. Pure and unit-pinned. */

export interface PolishAttemptRecord {
  /** ISO timestamp of the attempt. */
  at: string;
  /** The polished markdown this attempt produced (never lost). */
  markdown: string;
  /** The S4 violations the attempt failed on (empty = clean). */
  violations: string[];
  metrics: PostEditMetrics;
}

export function pickBestPolishAttempt(
  attempts: PolishAttemptRecord[],
): PolishAttemptRecord | null {
  if (attempts.length === 0) return null;
  const ranked = [...attempts].sort(
    (a, b) =>
      a.violations.length - b.violations.length ||
      b.metrics.finalDistinctNumbers - a.metrics.finalDistinctNumbers ||
      b.metrics.finalProseWords - a.metrics.finalProseWords ||
      b.metrics.finalAuthorityCitations - a.metrics.finalAuthorityCitations,
  );
  return ranked[0];
}

/* ── AR/EN pair parity (advisory, measured at P5) ────────────────── */

export interface ParitySide {
  authorityCitations: number;
  h2: number;
  proseWords: number;
}

export interface ParityResult {
  advisory: string | null;
  violations: string[];
  skipped: boolean;
}

/** The AR/EN reader-parity measurement between a pair's two finals
 *  (CONTENT-QUALITY-PIPELINE-REDESIGN: the task's gate list includes
 *  Arabic/English parity). MEASURED, with a narrow blocking set:
 *  a 0-vs-≥3 citation asymmetry or a <40% prose asymmetry is a gross
 *  reader-parity break — anything milder is advisory (the twins are
 *  independent native-language articles, NOT translations: per-language
 *  voice is the law, so tight numeric coupling would be wrong).
 *  Fail-open when the twin's final is not available yet (async
 *  twins: the first side of a pair publishes before its twin exists). */
export function compareLanguageParity(mine: ParitySide, twin: ParitySide | null): ParityResult {
  if (!twin) {
    return { advisory: null, violations: [], skipped: true };
  }
  const violations: string[] = [];
  const parts: string[] = [
    `citations ${mine.authorityCitations} vs twin ${twin.authorityCitations}`,
    `H2 ${mine.h2} vs twin ${twin.h2}`,
    `prose ${mine.proseWords} vs twin ${twin.proseWords}`,
  ];
  if (mine.authorityCitations === 0 && twin.authorityCitations >= 3) {
    violations.push(
      `AR/EN parity: this side carries 0 authority citations while its twin carries ${twin.authorityCitations} — the reader-parity contract is broken`,
    );
  }
  const smaller = Math.min(mine.proseWords, twin.proseWords);
  const larger = Math.max(mine.proseWords, twin.proseWords);
  if (larger > 0 && smaller / larger < 0.4) {
    violations.push(
      `AR/EN parity: this side's body prose (${mine.proseWords}) is under 40% of its twin's (${twin.proseWords}) — gross depth asymmetry between the pair's readers`,
    );
  }
  return {
    advisory: `pair parity (advisory): ${parts.join(" · ")}`,
    violations,
    skipped: false,
  };
}
