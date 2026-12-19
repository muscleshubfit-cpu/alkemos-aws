/**
 * src/lib/content-style-scanners.ts
 *
 * CONTENT-QUALITY-SKILLS D-1 (owner order 2026-12-20, Africa/Cairo) —
 * «نفّذ البند D-1 من خطة دمج مهارات المحتوى» with the approved scope:
 * the THREE high-precision detector families proven by P1, plus the
 * structural counters, as a STANDALONE READ-ONLY unit.
 *
 * WHAT THIS IS
 *   A pure, deterministic, zero-token measurement module for the style
 *   layer of article-shaped content (Arabic + English). It carries only
 *   the detector families P1 measured at 100% precision on its judged
 *   corpus (plan §13.7 / §13.9.7 — «العائلات عالية الـPrecision +
 *   العدّادات البنيوية فقط») plus purely structural counters (article /
 *   paragraph length, repetition, headings, links) and output-integrity
 *   counters. Detection regexes are ported from the committed P1
 *   instrument `scripts/blog-runner/style-baseline-audit.py` (the P1
 *   evidence base) — patterns provenance: the MIT skills under
 *   `.agents/skills/` (humanizer pattern families; humanizer-ar-msa),
 *   detection half only, no text copied from the skills.
 *
 * WHAT IT IS NOT (the D-1 contract — binding)
 *   * NOT a gate and NOT a mutator: every export MEASURES and RETURNS.
 *     No pass/fail verdict, no threshold promotion, no publish blocking,
 *     no auto-edit of articles (owner scope items: «عدم إنشاء بوابة
 *     تمنع النشر أو تعدّل المحتوى تلقائيًا»).
 *   * NOT wired to generation: nothing in src/ imports this module except
 *     its own unit tests. No pipeline stage, no publish path, no repair
 *     loop, no admin surface calls it (owner scope: «دون اتصال تنفيذي
 *     بمنظومة التوليد أو تعديل المقالات وقاعدة البيانات»).
 *   * ZERO dependencies: a leaf module — no imports at all, no DB, no
 *     network, no Supabase, no env read, no model call, zero tokens.
 *
 * THE THREE APPROVED FAMILIES (P1 evidence, plan §13.4/§13.9.4/§13.10.3)
 *   1. doc-narration (سرد الوثيقة) — AR+EN. P1 record: 7/7 true positives
 *      across both rounds and both languages (round 1: AR 2/2 + EN 2/2 ·
 *      corrected sample R1: 3/3) — 100% precision on the fired corpus.
 *   2. dramatic-fragment (المقطع الدرامي المبتور) — AR. P1 record: 1/1
 *      (round 1), no fires on the corrected sample — 100% precision on
 *      the fired corpus, narrow evidence base.
 *   3. ai-tell-words (كلمات AI عالية الدقة) — EN, narrowed to the two
 *      proven members: «quietly» (2/2 round 1) and «meaningful» in its
 *      vague-quantitative use (2/2 on the corrected sample — plan §13.9.7
 *      ««meaningful» في الاستخدام الكمّي الغامض»). The broad
 *      «meaningful»/«overall» match measured 0% in round 1 and is NOT
 *      implemented; the narrowing is a closed quantity-noun lexicon.
 *
 * EXCLUDED FAMILIES (not implemented — «استبعاد الكاشفات الأسلوبية غير
 * المثبتة») are pinned in EXCLUDED_STYLE_FAMILIES below with their P1
 * precision, so tests and future readers can see the boundary in code.
 *
 * OPERATIONAL SURFACE (owner order 2026-12-20, integration task —
 * «استبعاد كاشف "meaningful" من التشغيل الفعلي، مع الاحتفاظ بالأدلة
 * التاريخية في التوثيق»): the vague-quantitative «meaningful»
 * sub-detector is SILENT in actual operation — scanOperationalFamilies /
 * scanOperationalContentStyle never fire it (pinned in
 * OPERATIONAL_SILENT_SUBDETECTORS). The D-1 evidence surface
 * (scanAiTellWords / scanApprovedFamilies / scanContentStyle) keeps it
 * UNCHANGED so the embedded P1 ledger (its 2/2 corrected-sample true
 * positives, plan §13.10.3-ب) stays re-runnable as historical evidence
 * (its per-family precision flips with the sample — 0% then 100% — the
 * documented reason the owner excluded it from actual operation).
 *
 * ACCURACY BOUNDARIES (documented honesty — plan §13.10.3)
 *   * These are Precision numbers (share of fired alerts judged true on
 *     the P1 corpus), NOT Accuracy and NOT Recall: no independent
 *     fully-labeled reference set exists, so no Recall is claimed or
 *     implied anywhere in this module.
 *   * Per-family precision varies with the sample (the plan measured
 *     «meaningful» at 0% then 100% across two samples); the structural
 *     fact does not change: a regex sees a surface FORM, the skill
 *     definitions judge MEANING. This module can only report forms.
 *   * Word-boundary Arabic matching uses the Arabic-letter lookaround
 *     (the blog-msa.ts pattern), porting the P1-R1 `bounded()` fix that
 *     killed the «لذا»-inside-«الذاكرة» false-positive class.
 *   * The evidence base is small (12 approved true-positive cases over
 *     20 articles, 2 rounds); the corpus is embedded in the unit tests
 *     (`content-style-scanners.test.ts`) so the measurement is re-runnable.
 */

// ---------------------------------------------------------------------------
// Language primitives — ported from the P1 instrument (style-baseline-audit.py)
// ---------------------------------------------------------------------------

/** Arabic letter/digit token (same class the P1 instrument counts). */
const AR_WORD_RE = /[\u0621-\u064A\u0660-\u0669]+/g;
/** Latin/digit token, inner apostrophes and hyphens allowed (P1 parity). */
const EN_WORD_RE = /[A-Za-z0-9][A-Za-z0-9'’\-]*/g;

/**
 * ONE unified sentence rule for BOTH languages (P1-R1 note-2 law, plan
 * §13.10.1): a sentence ends at [. ! ؟ ? …] followed by whitespace, or at
 * a newline; leading bullets/connectors are stripped; fragments under
 * SENT_MIN_WORDS are not sentences; a sentence is "long" ABOVE 30 words.
 */
const SENT_SPLIT_RE = /(?<=[.!؟?…])\s+|\n+/;
const SENT_MIN_WORDS = 3;
export const SENT_LONG_WORDS = 30;

/** Arabic letter class for word-boundary lookarounds (blog-msa.ts pattern). */
const AR_LETTER_CLASS = "[\\u0621-\\u0652]";

/** AR_STOP — P1 verbatim, with the R1 fix: the corrupted glued token is
 * a clean «يتم» here (measured impact on the P1 corpus: zero). */
const AR_STOP = new Set(
  (
    "في من الى إلى على عن مع هذا هذه ذلك تلك هو هي هم هن أنّ أن الذي التي الذين اللاتي اللواتي " +
    "كان كانت يكون تكون كانت لا لم لن ما هل بل لكن أو ثم أو كما بين ضمن خلال بعد قبل عند حتى إذا " +
    "إذ كان قد ليس ليس هناك هنا حيثما ماذا كيف لماذا متى كم أشياء شيء بعض كل أي اى او ثم بل بله " +
    "هو هي نحن أنا أنت أنتم أنتن كنت كانوا يكونوا ستكون سيكون تم يتم"
  ).split(/\s+/),
);

/** EN_STOP — P1 verbatim. */
const EN_STOP = new Set(
  (
    "the a an and or but if then than that this these those of to in on at for with from by as is are was " +
    "were be been being it its they them their there here we you your he she his her i me my our us not no " +
    "do does did can could would should may might will shall have has had must also just more most some any " +
    "each other such only own same so too very s t don now into over under again further once"
  ).split(/\s+/),
);

export type ContentLanguage = "ar" | "en";

function wordsOf(text: string, lang: ContentLanguage): string[] {
  const re = lang === "ar" ? AR_WORD_RE : EN_WORD_RE;
  re.lastIndex = 0;
  return text.match(re) ?? [];
}

function contentWordsOf(text: string, lang: ContentLanguage): string[] {
  const stop = lang === "ar" ? AR_STOP : EN_STOP;
  return wordsOf(text, lang)
    .map((w) => w.toLowerCase())
    .filter((w) => !stop.has(w));
}

function sentencesOf(text: string, lang: ContentLanguage): string[] {
  const out: string[] = [];
  for (const part of text.split(SENT_SPLIT_RE)) {
    // P1 strips leading bullets/connectors from a sentence start; markdown
    // adds ordered-list markers ("2. ") and checkbox remnants the rendered
    // HTML never carried — strip those shapes too (a content number is safe:
    // it is only stripped when directly followed by . or ) ).
    const p = part
      .trim()
      .replace(/^[-—–•·[\]\s]+/, "")
      .replace(/^\d{1,3}[.)]\s*/, "");
    if (wordsOf(p, lang).length >= SENT_MIN_WORDS) out.push(p);
  }
  return out;
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// ---------------------------------------------------------------------------
// Approved families — detector surface (ported from the P1 instrument,
// with the approved narrowing for the ai-tell-words member «meaningful»)
// ---------------------------------------------------------------------------

export type StyleFamilyId = "doc-narration" | "dramatic-fragment" | "ai-tell-words";

/** Bound a plain Arabic phrase on both sides (Arabic-letter lookarounds —
 * the P1-R1 `bounded()` fix: «لذا» must never match inside «الذاكرة»). */
function arBounded(phrase: string): string {
  return `(?<!${AR_LETTER_CLASS})${escapeRegExp(phrase)}(?!${AR_LETTER_CLASS})`;
}

/** Documentary narration — AR surface forms (P1 AR_DOC_NARRATION). */
const DOC_NARRATION_AR: readonly RegExp[] = [
  new RegExp(
    `${arBounded("في هذا")} (?:الدليل|المقال|الملف) (?:ستتعلم|سنتعلم|ستجد|سنجد)`,
    "g",
  ),
  new RegExp(`${arBounded("هذا")} (?:الدليل|المقال) (?:يغطي|يتناول|يشرح)`, "g"),
];

/** Documentary narration — EN surface forms (P1 EN_DOC_NARRATION). */
const DOC_NARRATION_EN: readonly RegExp[] = [
  /\bin this (?:guide|article) (?:you|we)\b/gi,
  /\bthis (?:guide|article) covers\b/gi,
];

/** Dramatic rhetorical fragment — AR (P1 AR_DRAMATIC, leading bound only,
 * exactly like the instrument: «الحقيقة؟ معظمنا لا يحتاج…»). */
const DRAMATIC_FRAGMENT_AR: readonly RegExp[] = [
  new RegExp(
    `(?<!${AR_LETTER_CLASS})(?:الحقيقة|السؤال الحقيقي|المفارقة|النتيجة|الخلاصة)\\s*[؟?]`,
    "g",
  ),
];

/** AI tell-word «quietly» — bounded word match (P1 evidence 2/2). */
const AI_TELL_QUIETLY_RE = /\bquietly\b/gi;

/**
 * AI tell-word «meaningful» — NARROWED to the vague-quantitative use the
 * plan approved («في الاستخدام الكمّي الغامض», §13.9.7): fires only when
 * «meaningful» quantifies a measurement noun from this CLOSED lexicon
 * (P1 true usage: «a meaningful bundle of», «by meaningful margins»;
 * P1 judged-false usage that must NOT fire: «meaningful interference» —
 * technical term, «a meaningful multi-day drift» — already quantified).
 * Boundary: nouns outside the lexicon are never flagged (documented
 * false-negative risk — this is a measurement, not a gate).
 */
const MEANINGFUL_QUANTITY_NOUNS: readonly string[] = [
  "bundle",
  "margins",
  "margin",
  "amount",
  "amounts",
  "quantity",
  "quantities",
  "increase",
  "increases",
  "gain",
  "gains",
  "improvement",
  "improvements",
  "difference",
  "differences",
  "change",
  "changes",
  "boost",
  "reduction",
  "reductions",
  "saving",
  "savings",
  "chunk",
  "portion",
  "portions",
  "jump",
  "jumps",
  "drop",
  "drops",
  "deficit",
  "surplus",
  "share",
  "percentage",
  "percentages",
  "uptick",
  "bump",
];

const AI_TELL_MEANINGFUL_RE = new RegExp(
  `\\bmeaningful\\b(?:\\s+[a-z][a-z-]*){0,2}\\s+(?:${MEANINGFUL_QUANTITY_NOUNS.join(
    "|",
  )})\\b`,
  "gi",
);

export interface StyleFinding {
  family: StyleFamilyId;
  language: ContentLanguage;
  /** The regex source that fired (reviewable, deterministic). */
  pattern: string;
  /** The matched surface form. */
  match: string;
  /** Character index of the match in the scanned text. */
  index: number;
  /** Context window (±90 chars, P1 review format). */
  context: string;
}

const CONTEXT_WIDTH = 90;

function findWith(
  text: string,
  family: StyleFamilyId,
  language: ContentLanguage,
  patterns: readonly RegExp[],
): StyleFinding[] {
  const out: StyleFinding[] = [];
  for (const re of patterns) {
    re.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const start = Math.max(0, m.index - CONTEXT_WIDTH);
      const end = Math.min(text.length, m.index + m[0].length + CONTEXT_WIDTH);
      out.push({
        family,
        language,
        pattern: re.source,
        match: m[0],
        index: m.index,
        context: text.slice(start, end).trim(),
      });
      if (m[0].length === 0) re.lastIndex += 1; // zero-width safety
    }
  }
  return out;
}

/** Family 1 — documentary narration («سرد الوثيقة»): the text tells the
 * reader what the DOCUMENT will do («في هذا الدليل ستتعلم…» / "In this
 * guide you'll learn…") instead of doing it. Fires on the P1 corpus 7/7. */
export function scanDocNarration(
  text: string,
  lang: ContentLanguage,
): StyleFinding[] {
  if (!text) return [];
  return findWith(
    text,
    "doc-narration",
    lang,
    lang === "ar" ? DOC_NARRATION_AR : DOC_NARRATION_EN,
  );
}

/** Family 2 — dramatic rhetorical fragment («المقطع الدرامي المبتور»):
 * a truncated dramatic address — «الحقيقة؟» and its closed set. P1: 1/1. */
export function scanDramaticFragment(text: string): StyleFinding[] {
  if (!text) return [];
  return findWith(text, "dramatic-fragment", "ar", DRAMATIC_FRAGMENT_AR);
}

/** Family 3 — AI tell-words, EN, the two proven members only:
 * «quietly» (bounded word) + «meaningful» (vague-quantitative narrowing).
 * The broad EN_AI_WORDS list from the P1 instrument (overall, crucial,
 * delve…) is deliberately NOT ported — it measured 0% where it fired. */
export function scanAiTellWords(text: string): StyleFinding[] {
  if (!text) return [];
  return [
    ...findWith(text, "ai-tell-words", "en", [AI_TELL_QUIETLY_RE]),
    ...findWith(text, "ai-tell-words", "en", [AI_TELL_MEANINGFUL_RE]),
  ];
}

/** All approved families for one language, in a fixed order. */
export function scanApprovedFamilies(
  text: string,
  lang: ContentLanguage,
): StyleFinding[] {
  if (lang === "ar") {
    return [...scanDocNarration(text, "ar"), ...scanDramaticFragment(text)];
  }
  return [...scanDocNarration(text, "en"), ...scanAiTellWords(text)];
}

// ---------------------------------------------------------------------------
// Operational surface (owner order 2026-12-20 — the integration task:
// «استبعاد كاشف "meaningful" من التشغيل الفعلي، مع الاحتفاظ بالأدلة
// التاريخية في التوثيق عند الحاجة. لا توسّع نطاق الكاشفات أو تعاود بناء
// الوحدة»). Additive only: the D-1 evidence surface above is untouched.
// ---------------------------------------------------------------------------

/** The two members of the ai-tell-words family (sub-detectors). */
export type AiTellSubDetectorId = "quietly" | "meaningful-quantitative";

/**
 * Sub-detectors that are SILENT in actual operation (owner order
 * 2026-12-20, integration task). WHY: the plan measured the
 * «meaningful» family's precision flipping with the sample (0% on the
 * round-1 corpus — §13.4 — then 100% on the corrected sample — §13.9.4;
 * both judged verdicts are embedded verbatim in the unit tests as the
 * PRESERVED HISTORICAL EVIDENCE, re-run by `scanAiTellWords` tests).
 * An unstable-per-sample detector must not participate in real runs.
 * «quietly» (2/2 in both P1 rounds) stays operational.
 */
export const OPERATIONAL_SILENT_SUBDETECTORS: readonly AiTellSubDetectorId[] = [
  "meaningful-quantitative",
];

/** The operational ai-tell-words surface: «quietly» only — the
 * vague-quantitative «meaningful» member is excluded from actual
 * operation per the owner order (see OPERATIONAL_SILENT_SUBDETECTORS). */
function scanOperationalAiTellWords(text: string): StyleFinding[] {
  if (!text) return [];
  return findWith(text, "ai-tell-words", "en", [AI_TELL_QUIETLY_RE]);
}

/**
 * The OPERATIONAL detector surface — the approved families minus the
 * operationally silent sub-detectors. This is what content-workflow
 * measurement (the skills-usage protocol, the offline audit script
 * scripts/blog-runner/style-audit.mts, agent content tasks) runs; the
 * D-1 evidence entry points above stay unchanged for the embedded
 * P1 ledger.
 */
export function scanOperationalFamilies(
  text: string,
  lang: ContentLanguage,
): StyleFinding[] {
  if (lang === "ar") {
    return [...scanDocNarration(text, "ar"), ...scanDramaticFragment(text)];
  }
  return [...scanDocNarration(text, "en"), ...scanOperationalAiTellWords(text)];
}

// ---------------------------------------------------------------------------
// Family metadata — the P1 evidence base, machine-readable in code
// ---------------------------------------------------------------------------

export interface StyleFamilyEvidence {
  readonly id: StyleFamilyId;
  readonly languages: readonly ContentLanguage[];
  /** Cases the family fired on the P1 corpus (both rounds). */
  readonly p1Fired: number;
  /** Of which the P1 manual review judged true. */
  readonly p1TruePositives: number;
  /** Precision = truePositives / fired (percent). */
  readonly p1PrecisionPct: number;
  /** Documented accuracy boundary (honesty, not marketing). */
  readonly boundary: string;
}

export const APPROVED_STYLE_FAMILIES: readonly StyleFamilyEvidence[] = [
  {
    id: "doc-narration",
    languages: ["ar", "en"],
    p1Fired: 7,
    p1TruePositives: 7,
    p1PrecisionPct: 100,
    boundary:
      "Surface form only; fires on closed phrase sets. Evidence: 7 cases over 2 P1 rounds (4 AR + 3 EN). Paraphrased narration is invisible.",
  },
  {
    id: "dramatic-fragment",
    languages: ["ar"],
    p1Fired: 1,
    p1TruePositives: 1,
    p1PrecisionPct: 100,
    boundary:
      "Narrowest evidence base (1 case, round-1 sample; zero fires on the corrected sample). Closed question-word set; a genuine question is indistinguishable from the pattern by form.",
  },
  {
    id: "ai-tell-words",
    languages: ["en"],
    p1Fired: 4,
    p1TruePositives: 4,
    p1PrecisionPct: 100,
    boundary:
      "«quietly»: bounded word, 2/2 (both quietly+harmful-verb). «meaningful»: narrowed to the closed quantity-noun lexicon (2/2 on the corrected sample; the broad match measured 0/2 in round 1) — quantity nouns outside the lexicon are never flagged.",
  },
];

export interface ExcludedStyleFamily {
  readonly id: string;
  readonly languages: readonly ContentLanguage[];
  /** P1 precision where it fired (plan §13.4 / §13.9.4). */
  readonly p1PrecisionPct: number;
  readonly reason: string;
}

/**
 * The unproven stylistic families P1 measured and the owner scope EXCLUDED
 * («استبعاد الكاشفات الأسلوبية غير المثبتة»). Not implemented anywhere
 * in this module; listed so the exclusion is pinned in code and tests.
 */
export const EXCLUDED_STYLE_FAMILIES: readonly ExcludedStyleFamily[] = [
  {
    id: "hedge",
    languages: ["ar"],
    p1PrecisionPct: 0,
    reason: "«قد يكون» — judged false on real scientific hedging in both rounds (0/1, then 0/2).",
  },
  {
    id: "transition",
    languages: ["ar"],
    p1PrecisionPct: 0,
    reason: "«لذا/مع ذلك» — the 7 round-1 fires were substring accidents; the 2 real R1 fires were legitimate contrast.",
  },
  {
    id: "canned-close",
    languages: ["ar", "en"],
    p1PrecisionPct: 0,
    reason: "«الخلاصة»/canned closings — all judged uses were ordinary words or subheadings.",
  },
  {
    id: "not-x-but-y",
    languages: ["ar", "en"],
    p1PrecisionPct: 20,
    reason: "«ليس X بل Y» / «not X but Y» — mostly real scientific contrast or real opposing positions (AR 20% corrected sample; EN 50% round 1).",
  },
  {
    id: "ai-words-broad",
    languages: ["en"],
    p1PrecisionPct: 0,
    reason: "Broad EN tell-word list (overall, crucial, delve…) — 0/6 on the round-1 sample; only the narrowed quietly/meaningful members earned approval.",
  },
];

// ---------------------------------------------------------------------------
// Structural counters — measurement only, no thresholds
// ---------------------------------------------------------------------------

/** Strip markdown syntax for COUNTING (findings scan raw text — boundary
 * regexes are immune to ** and [] chars; counts must not count markup). */
function stripMarkdownForCounting(text: string): string {
  return text
    .replace(/^#{1,6}[ \t]+/gm, "")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\[([^\]]*)\]\([^)]*$/gm, "$1")
    .replace(/\*\*|__/g, " ")
    .replace(/`{1,3}/g, " ")
    .replace(/<\/?[a-z][a-z0-9]*(?:\s[^<>]*)?>/gi, " ");
}

const LIST_MARKER_RE = /^[\s]*(?:[-*+]|\d{1,3}[.)])[ \t]+/;

interface TextBlocks {
  headings: Array<{ level: number; text: string }>;
  proseLines: string[];
  listItems: string[];
}

function splitBlocks(text: string): TextBlocks {
  const headings: Array<{ level: number; text: string }> = [];
  const proseLines: string[] = [];
  const listItems: string[] = [];
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    const h = /^(#{1,6})[ \t]*(.*)$/.exec(line);
    if (h) {
      headings.push({ level: h[1].length, text: h[2].trim() });
      continue;
    }
    if (LIST_MARKER_RE.test(line)) {
      listItems.push(line.replace(LIST_MARKER_RE, ""));
      proseLines.push(line.replace(LIST_MARKER_RE, ""));
      continue;
    }
    proseLines.push(line);
  }
  return { headings, proseLines, listItems };
}

export interface LinkMetrics {
  total: number;
  internal: number;
  external: number;
  images: number;
  bareUrls: number;
  emptyLabel: number;
  emptyUrl: number;
  unclosedSyntax: number;
}

function countLinks(text: string): LinkMetrics {
  const images = (text.match(/!\[[^\]]*\]\([^)]*\)/g) ?? []).length;
  const linkRe = /(?<!!)\[([^\]\n]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
  let internal = 0;
  let external = 0;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(text)) !== null) {
    const url = m[2].toLowerCase();
    if (url.startsWith("/") || url.startsWith("#") || url.includes("alkemos.com")) {
      internal += 1;
    } else {
      external += 1;
    }
  }
  const emptyLabel = (text.match(/\[\s*\]\(/g) ?? []).length;
  const emptyUrl = (text.match(/\[[^\]\n]*\]\(\s*\)/g) ?? []).length;
  const unclosed = (text.match(/\[[^\]\n]*\]\([^\)\n]*$/gm) ?? []).length;
  const bareUrls = (text.match(/(?<!\()https?:\/\/[^\s)\]]+/g) ?? []).length;
  return {
    total: internal + external,
    internal,
    external,
    images,
    bareUrls,
    emptyLabel,
    emptyUrl,
    unclosedSyntax: unclosed,
  };
}

export interface RepetitionMetrics {
  /** Share of 5-gram tokens that appear more than once (P1 definition). */
  repeated5GramShare: number;
  /** Share of the 10 most frequent content words (lexical homogeneity). */
  top10ContentWordShare: number;
  /** How many distinct two-word sentence openings the text has. */
  distinctSentenceOpenings: number;
  /** Share of the single most frequent sentence opening. */
  topSentenceOpeningShare: number;
}

function countRepetition(
  prose: string,
  lang: ContentLanguage,
  sents: string[],
): RepetitionMetrics {
  const toks = wordsOf(prose, lang).map((w) => w.toLowerCase());
  const gramCount = Math.max(0, toks.length - 4);
  const grams = new Map<string, number>();
  for (let i = 0; i < gramCount; i += 1) {
    const g = toks.slice(i, i + 5).join(" ");
    grams.set(g, (grams.get(g) ?? 0) + 1);
  }
  const totalGrams = grams.size ? gramCount : 0;
  let repeatedTokens = 0;
  for (const c of grams.values()) if (c > 1) repeatedTokens += c;
  const repeated5GramShare = totalGrams ? repeatedTokens / totalGrams : 0;

  const cw = contentWordsOf(prose, lang);
  const freq = new Map<string, number>();
  for (const w of cw) freq.set(w, (freq.get(w) ?? 0) + 1);
  const top = [...freq.values()].sort((a, b) => b - a).slice(0, 10);
  const top10Share = cw.length
    ? top.reduce((a, b) => a + b, 0) / cw.length
    : 0;

  const opens = new Map<string, number>();
  for (const s of sents) {
    const ws = wordsOf(s, lang).slice(0, 2).map((w) => w.toLowerCase());
    if (ws.length) {
      const key = ws.join(" ");
      opens.set(key, (opens.get(key) ?? 0) + 1);
    }
  }
  const openTotal = [...opens.values()].reduce((a, b) => a + b, 0);
  const topOpen = opens.size ? Math.max(...opens.values()) : 0;
  return {
    repeated5GramShare: Math.round(repeated5GramShare * 1000) / 1000,
    top10ContentWordShare: Math.round(top10Share * 1000) / 1000,
    distinctSentenceOpenings: opens.size,
    topSentenceOpeningShare: openTotal ? Math.round((topOpen / openTotal) * 1000) / 1000 : 0,
  };
}

export interface HeadingMetrics {
  total: number;
  byLevel: { h1: number; h2: number; h3: number; h4: number; h5: number; h6: number };
}

export interface ArticleStructureMetrics {
  language: ContentLanguage;
  /** Prose words (markup stripped, headings excluded — P1 body discipline). */
  words: number;
  sentences: number;
  sentenceWordsAvg: number;
  /** Sentences above the unified >30-word rule (§13.10.1). */
  longSentenceCount: number;
  longSentenceSharePct: number;
  /** Prose blocks of ≥ 8 words (P1 paragraph definition). */
  paragraphs: number;
  paragraphWordsAvg: number;
  paragraphWordsMax: number;
  headings: HeadingMetrics;
  listItems: number;
  links: LinkMetrics;
  repetition: RepetitionMetrics;
  /** Em dashes (— –) in the prose region (P1 structural counter). */
  emDashes: number;
  /** Markdown bold pairs (**…**) in the whole text. */
  boldSpans: number;
}

/** Structural counters for article-shaped text (markdown or plain prose).
 * Measurement only — no threshold, no verdict. */
export function measureArticleStructure(
  text: string,
  lang: ContentLanguage,
): ArticleStructureMetrics {
  const clean = stripMarkdownForCounting(text ?? "");
  const blocks = splitBlocks(text ?? "");
  const proseLines = blocks.proseLines.map((l) =>
    stripMarkdownForCounting(l),
  );
  const prose = proseLines.join("\n");

  const allWords = wordsOf(prose, lang);
  const sents = sentencesOf(prose, lang);
  const sentLens = sents.map((s) => wordsOf(s, lang).length);
  const paras = proseLines
    .map((l) => wordsOf(l, lang).length)
    .filter((n) => n >= 8);
  const longCount = sentLens.filter((n) => n > SENT_LONG_WORDS).length;

  const byLevel: HeadingMetrics["byLevel"] = { h1: 0, h2: 0, h3: 0, h4: 0, h5: 0, h6: 0 };
  for (const h of blocks.headings) {
    const key = ("h" + h.level) as keyof HeadingMetrics["byLevel"];
    byLevel[key] += 1;
  }

  return {
    language: lang,
    words: allWords.length,
    sentences: sents.length,
    sentenceWordsAvg:
      sentLens.length > 0
        ? Math.round((sentLens.reduce((a, b) => a + b, 0) / sentLens.length) * 10) / 10
        : 0,
    longSentenceCount: longCount,
    longSentenceSharePct:
      sentLens.length > 0
        ? Math.round((100 * longCount) / sentLens.length * 10) / 10
        : 0,
    paragraphs: paras.length,
    paragraphWordsAvg:
      paras.length > 0
        ? Math.round((paras.reduce((a, b) => a + b, 0) / paras.length) * 10) / 10
        : 0,
    paragraphWordsMax: paras.length > 0 ? Math.max(...paras) : 0,
    headings: { total: blocks.headings.length, byLevel },
    listItems: blocks.listItems.length,
    links: countLinks(text ?? ""),
    repetition: countRepetition(prose, lang, sents),
    emDashes: (prose.match(/[—–]/g) ?? []).length,
    boldSpans: Math.floor(((text ?? "").match(/\*\*/g) ?? []).length / 2),
  };
}

// ---------------------------------------------------------------------------
// Output-integrity counters — deterministic defect COUNTS, never verdicts
// ---------------------------------------------------------------------------

const INTEGRITY_TAG_SET: readonly string[] = [
  "strong", "b", "em", "i", "u", "code", "a", "p", "div", "span",
  "ul", "ol", "li", "blockquote", "table", "tr", "td", "th",
  "h1", "h2", "h3", "h4", "h5", "h6", "sup", "sub",
];

export interface PlaceholderMetrics {
  todo: number;
  fixme: number;
  xxx: number;
  tbd: number;
  undefined: number;
  nan: number;
  loremIpsum: number;
  cjkPlaceholderBracket: number;
  total: number;
}

export interface OutputIntegrityMetrics {
  /** Odd number of ** markers (an unclosed bold span exists). */
  unbalancedBold: boolean;
  /** Odd number of ` markers (an unclosed code span exists). */
  unbalancedInlineCode: boolean;
  /** Sum of |open − close| over the inline/block HTML tag set. */
  unbalancedHtmlTagTotal: number;
  /** Markdown links that reach end-of-line without a closing paren. */
  unclosedLinkSyntax: number;
  /** Heading lines with no text (e.g. «## » alone). */
  emptyHeadings: number;
  placeholders: PlaceholderMetrics;
  /** All defect counters summed (a measurement, NOT a gate). */
  totalIssueCount: number;
}

/** Output-integrity counters for generated article markdown (salience:
 * leaked placeholders, unbalanced markup, broken link syntax). */
export function measureOutputIntegrity(text: string): OutputIntegrityMetrics {
  const t = text ?? "";
  const boldMarkers = (t.match(/\*\*/g) ?? []).length;
  const codeMarkers = (t.match(/`/g) ?? []).length;

  let tagImbalance = 0;
  for (const tag of INTEGRITY_TAG_SET) {
    const open = (
      t.match(new RegExp(`<${tag}(?=[\\s>])`, "gi")) ?? []
    ).length;
    const close = (t.match(new RegExp(`</${tag}>`, "gi")) ?? []).length;
    tagImbalance += Math.abs(open - close);
  }

  const placeholderCounts = {
    todo: (t.match(/\bTODO\b/g) ?? []).length,
    fixme: (t.match(/\bFIXME\b/g) ?? []).length,
    xxx: (t.match(/\bXXX\b/g) ?? []).length,
    tbd: (t.match(/\bTBD\b/g) ?? []).length,
    undefined: (t.match(/\bundefined\b/g) ?? []).length,
    nan: (t.match(/\bNaN\b/g) ?? []).length,
    loremIpsum: (t.match(/\blorem ipsum\b/gi) ?? []).length,
    cjkPlaceholderBracket: (t.match(/【/g) ?? []).length,
  };
  const placeholders: PlaceholderMetrics = {
    ...placeholderCounts,
    total:
      placeholderCounts.todo +
      placeholderCounts.fixme +
      placeholderCounts.xxx +
      placeholderCounts.tbd +
      placeholderCounts.undefined +
      placeholderCounts.nan +
      placeholderCounts.loremIpsum +
      placeholderCounts.cjkPlaceholderBracket,
  };

  const emptyHeadings = (t.match(/^#{1,6}[ \t]*$/gm) ?? []).length;
  const unclosedLinkSyntax = (t.match(/\[[^\]\n]*\]\([^\)\n]*$/gm) ?? []).length;

  const totalIssueCount =
    (boldMarkers % 2 === 1 ? 1 : 0) +
    (codeMarkers % 2 === 1 ? 1 : 0) +
    tagImbalance +
    unclosedLinkSyntax +
    emptyHeadings +
    placeholders.total;

  return {
    unbalancedBold: boldMarkers % 2 === 1,
    unbalancedInlineCode: codeMarkers % 2 === 1,
    unbalancedHtmlTagTotal: tagImbalance,
    unclosedLinkSyntax,
    emptyHeadings,
    placeholders,
    totalIssueCount,
  };
}

// ---------------------------------------------------------------------------
// The single read-only entry point
// ---------------------------------------------------------------------------

export interface ContentStyleScanReport {
  language: ContentLanguage;
  /** The three approved families' findings (empty when clean). */
  findings: StyleFinding[];
  /** Findings per family (measurement counters). */
  familyCounts: Record<StyleFamilyId, number>;
  structure: ArticleStructureMetrics;
  integrity: OutputIntegrityMetrics;
}

/**
 * Scan article text with the D-1 approved surface: the three high-precision
 * families + structural counters + output-integrity counters.
 *
 * READ-ONLY CONTRACT: returns a fresh plain report; never mutates the input;
 * never writes anywhere; contains no pass/fail verdict — callers (a future
 * owner-ordered audit script, a human, a review) read the numbers and judge.
 * FAQ/body separation is the caller's discipline (the P1 instrument measures
 * body separately from FAQ — pass the region you want measured).
 */
export function scanContentStyle(
  text: string,
  lang: ContentLanguage,
): ContentStyleScanReport {
  return buildReport(scanApprovedFamilies(text ?? "", lang), text ?? "", lang);
}

/**
 * The OPERATIONAL full report — same shape and the same read-only contract,
 * but the detector families come from scanOperationalFamilies (the
 * vague-quantitative «meaningful» sub-detector is silent — owner order
 * 2026-12-20). This is the entry point for actual content-workflow runs:
 * the skills-usage protocol (`.agents/README.md`) and the offline audit
 * script `scripts/blog-runner/style-audit.mts`.
 */
export function scanOperationalContentStyle(
  text: string,
  lang: ContentLanguage,
): ContentStyleScanReport {
  return buildReport(
    scanOperationalFamilies(text ?? "", lang),
    text ?? "",
    lang,
  );
}

function buildReport(
  findings: readonly StyleFinding[],
  text: string,
  lang: ContentLanguage,
): ContentStyleScanReport {
  const familyCounts: Record<StyleFamilyId, number> = {
    "doc-narration": 0,
    "dramatic-fragment": 0,
    "ai-tell-words": 0,
  };
  for (const f of findings) familyCounts[f.family] += 1;
  return {
    language: lang,
    findings: [...findings],
    familyCounts,
    structure: measureArticleStructure(text, lang),
    integrity: measureOutputIntegrity(text),
  };
}
