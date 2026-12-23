/**
 * src/lib/style-audit-guards.ts
 *
 * CONTENT-CONSTANT GUARDS for before/after point-edit comparisons
 * (CONTENT-QUALITY-SKILLS — owner order 2026-12-20 «جولة الإكمال والتصحيح
 * النهائي»: fix the style-audit shortcomings — heading TEXT/LEVEL/ORDER
 * comparison instead of counts only, Markdown/HTML integrity-degradation
 * detection, keep the link and number guards, and make ANY actual guard
 * violation exit non-zero).
 *
 * WHAT IT IS
 *   A pure leaf module (the only import is a TYPE import, erased at runtime —
 *   no DB, no network, no Supabase, no env, zero tokens): the single source
 *   of the content-constant guards shared by the OFFLINE test-harness CLI
 *   `scripts/blog-runner/style-audit.mts` (compare mode) and its unit tests
 *   (`src/lib/__tests__/style-audit-guards.test.ts`). No fork, no second
 *   implementation.
 *
 * WHAT THE GUARDS PROTECT (plan §9.3 success criteria — «ثوابت المحتوى»)
 *   1. link-multiset         — markdown links + bare URLs as a multiset
 *                              (a link may not be added/removed/changed).
 *   2. number-multiset       — Western + Arabic-Indic digit tokens with
 *                              common intra-number separators (numbers,
 *                              doses, ratios, dates may not change).
 *   3. heading-sequence      — the ordered list of (level, text) heading
 *                              pairs. This is the R2 fix: the previous
 *                              guard compared per-level COUNTS only, so a
 *                              renamed heading, a reordered pair, or a
 *                              swapped ##/### ladder with identical counts
 *                              passed silently. The sequence guard catches
 *                              text changes, level changes and reordering;
 *                              the old counts comparison is still reported
 *                              (headingCountsIdentical) for transparency.
 *   4. integrity-degradation — output-integrity counters (from
 *                              `measureOutputIntegrity`) may not get WORSE:
 *                              introducing unbalanced bold/code, HTML tag
 *                              imbalance, unclosed link syntax, empty
 *                              headings or template placeholders is a
 *                              violation; FIXING pre-existing defects is
 *                              allowed (improvement is never a violation).
 *   5. json-key-multiset     — (COMPLETION round 2026-12-23 — the Alkemos
 *                              local instruction layer's hard rule «لا
 *                              تُغيّر مفاتيح JSON») the multiset of JSON
 *                              object member keys anywhere in the text: a
 *                              key may not be added, removed, or renamed.
 *                              Protects the STRUCTURED content paths
 *                              (recipes faq/substitutions JSON, meal-plan
 *                              and workout-plan plan JSON) whose skeletons
 *                              are contracts, not prose.
 *   6. html-tag-multiset     — (same round — «لا تُغيّر وسوم HTML/JSX») the
 *                              multiset of HTML/JSX tag tokens (tag name,
 *                              case preserved — <Table> is not <table>;
 *                              closing tags recorded as "/name"): a tag
 *                              may not be added, removed, renamed, or
 *                              case-flipped. Tag BALANCE stays the
 *                              integrity guard's job (a pair that breaks
 *                              both fires both — honest, not noisy).
 *
 * WHAT IT IS NOT
 *   Not a publish gate: guards are TEST-harness assertions over a before/
 *   after pair (the skills-usage protocol step 5, `.agents/README.md`).
 *   Nothing here is wired to any publish path, and the module never reads
 *   or writes anything — it receives strings and integrity metrics.
 */

import type { OutputIntegrityMetrics } from "./content-style-scanners";

// ── link guard (unchanged semantics — owner order: keep it) ────────────────

const MD_LINK_RE = /\]\(([^)]+)\)/g;
const BARE_URL_RE = /https?:\/\/[^\s)\]]+/g;
/** Western + Arabic-Indic digits with common intra-number separators. */
const NUMBER_RE = /[0-9٠-٩]+(?:[.,:/][0-9٠-٩]+)*/g;

export function multiset(items: readonly string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const it of items) out[it] = (out[it] ?? 0) + 1;
  return out;
}

export function multisetsEqual(
  a: Record<string, number>,
  b: Record<string, number>,
): boolean {
  const ka = Object.keys(a).sort();
  const kb = Object.keys(b).sort();
  if (ka.length !== kb.length) return false;
  return ka.every((k) => a[k] === b[k]);
}

export function linkMultiset(text: string): Record<string, number> {
  const links: string[] = [];
  for (const m of text.matchAll(MD_LINK_RE)) links.push(m[1]);
  for (const m of text.matchAll(BARE_URL_RE)) links.push(m[0]);
  return multiset(links);
}

export function numberMultiset(text: string): Record<string, number> {
  return multiset(text.match(NUMBER_RE) ?? []);
}

// ── heading guards (the R2 fix: sequence, not counts) ─────────────────────

export interface HeadingRef {
  /** 1–6 (markdown ATX level). */
  level: number;
  /** Normalized text: trimmed, internal whitespace runs collapsed. */
  text: string;
}

const HEADING_LINE_RE = /^(\s{0,3}#{1,6})\s(.*)$/;

/**
 * The ordered (level, text) heading sequence of a markdown document.
 * Normalization is whitespace-only (no case folding): a heading is content,
 * and any word/case change must trip the guard.
 */
export function headingSequence(text: string): HeadingRef[] {
  const out: HeadingRef[] = [];
  for (const line of text.split(/\r?\n/)) {
    const m = HEADING_LINE_RE.exec(line);
    if (m) {
      out.push({
        level: m[1].trim().length,
        text: m[2].trim().replace(/\s+/g, " "),
      });
    }
  }
  return out;
}

/** Per-level counts (the PREVIOUS, weaker guard — kept for transparency). */
export function headingCounts(text: string): Record<string, number> {
  const out: Record<string, number> = {};
  for (const h of headingSequence(text)) {
    const level = `h${h.level}`;
    out[level] = (out[level] ?? 0) + 1;
  }
  return out;
}

export function headingSequencesEqual(
  before: readonly HeadingRef[],
  after: readonly HeadingRef[],
): boolean {
  if (before.length !== after.length) return false;
  return before.every(
    (h, i) => h.level === after[i].level && h.text === after[i].text,
  );
}

/** Human-readable first difference for the violation detail (or null). */
export function firstHeadingSequenceDiff(
  before: readonly HeadingRef[],
  after: readonly HeadingRef[],
): string | null {
  const n = Math.max(before.length, after.length);
  if (before.length !== after.length) {
    return `heading count ${before.length}→${after.length}`;
  }
  for (let i = 0; i < n; i += 1) {
    const b = before[i];
    const a = after[i];
    if (!b || !a) return `heading[${i}] added/removed`;
    if (b.level !== a.level) {
      return `heading[${i}] level h${b.level}→h${a.level} ("${b.text}")`;
    }
    if (b.text !== a.text) {
      return `heading[${i}] text "${b.text}"→"${a.text}"`;
    }
  }
  return null;
}

// ── JSON-key guard (structured content: recipes / meal & workout plans) ─────

/**
 * A JSON object member key: a double-quoted string followed by a colon.
 * Escapes inside the key are handled. Applied to ANY text — a full JSON
 * document or JSON embedded in markdown — because the guard compares the
 * SAME pair before/after, consistent extractions cancel out (the same
 * philosophy as numberMultiset over text tokens).
 */
const JSON_KEY_RE = /"((?:[^"\\]|\\.)*)"\s*:/g;

export function jsonKeyMultiset(text: string): Record<string, number> {
  const keys: string[] = [];
  for (const m of text.matchAll(JSON_KEY_RE)) keys.push(m[1]);
  return multiset(keys);
}

// ── HTML/JSX tag guard (markup is a contract, not prose) ────────────────────

/**
 * An HTML/JSX tag token: `<name attrs>`, `</name>`, `<name attrs />`.
 * The tag NAME keeps its case (JSX components are case-sensitive:
 * <Table> is not <table>); a closing tag is recorded as "/name". The
 * self-closing slash is not part of the token (`<br/>` === `<br>` ===
 * "br") — BALANCE is the integrity guard's job; MEMBERSHIP is this
 * guard's job. Quoted attribute values may contain `>` safely.
 */
const HTML_TAG_RE =
  /<(\/?)([A-Za-z][A-Za-z0-9]*)((?:"[^"]*"|'[^']*'|[^>"'])*)>/g;

export function htmlTagMultiset(text: string): Record<string, number> {
  const tags: string[] = [];
  for (const m of text.matchAll(HTML_TAG_RE)) tags.push(`${m[1]}${m[2]}`);
  return multiset(tags);
}

// ── integrity-degradation guard (the R2 fix: regression detection) ─────────

export interface IntegrityDegradation {
  degraded: boolean;
  /** Per-field worsenings, human-readable (empty when not degraded). */
  fields: string[];
}

/**
 * Output-integrity may not get WORSE between before and after. Improvement
 * (fixing a pre-existing defect) and no-change are both fine; ANY worsening
 * of ANY counter is a degradation. `totalIssueCount` is checked as well as
 * the individual fields so a future counter addition cannot slip through.
 */
export function integrityDegradation(
  before: OutputIntegrityMetrics,
  after: OutputIntegrityMetrics,
): IntegrityDegradation {
  const fields: string[] = [];
  const worse = (name: string, b: number | boolean, a: number | boolean) => {
    if (typeof b === "boolean" || typeof a === "boolean") {
      if (a === true && b === false) fields.push(`${name}: ${b}→${a}`);
    } else if (a > b) {
      fields.push(`${name}: ${b}→${a}`);
    }
  };
  worse("unbalancedBold", before.unbalancedBold, after.unbalancedBold);
  worse(
    "unbalancedInlineCode",
    before.unbalancedInlineCode,
    after.unbalancedInlineCode,
  );
  worse(
    "unbalancedHtmlTagTotal",
    before.unbalancedHtmlTagTotal,
    after.unbalancedHtmlTagTotal,
  );
  worse(
    "unclosedLinkSyntax",
    before.unclosedLinkSyntax,
    after.unclosedLinkSyntax,
  );
  worse("emptyHeadings", before.emptyHeadings, after.emptyHeadings);
  worse(
    "placeholdersTotal",
    before.placeholders.total,
    after.placeholders.total,
  );
  worse("totalIssueCount", before.totalIssueCount, after.totalIssueCount);
  return { degraded: fields.length > 0, fields };
}

// ── the combined guard evaluation ───────────────────────────────────────────

export type ContentGuardId =
  | "link-multiset"
  | "number-multiset"
  | "heading-sequence"
  | "integrity-degradation"
  | "json-key-multiset"
  | "html-tag-multiset";

export interface ContentGuardViolation {
  guard: ContentGuardId;
  detail: string;
}

export interface ContentGuardsMeasurement {
  linkMultisetIdentical: boolean;
  numberMultisetIdentical: boolean;
  /** The R2 guard: full (level, text, order) sequence identity. */
  headingSequenceIdentical: boolean;
  /** The old weak check, reported for transparency (never sufficient). */
  headingCountsIdentical: boolean;
  headingsCountBefore: number;
  headingsCountAfter: number;
  headingFirstDiff: string | null;
  integrityDegraded: boolean;
  integrityDegradedFields: string[];
  /** The structured-content guards (2026-12-23): JSON keys + HTML/JSX tags. */
  jsonKeysIdentical: boolean;
  jsonKeyCountBefore: number;
  jsonKeyCountAfter: number;
  htmlTagsIdentical: boolean;
  htmlTagCountBefore: number;
  htmlTagCountAfter: number;
}

export interface ContentGuardsResult {
  violations: ContentGuardViolation[];
  measurements: ContentGuardsMeasurement;
  /** True iff violations is empty (the CLI's honest-exit condition). */
  pass: boolean;
}

/**
 * Evaluate every content-constant guard over a before/after pair. Pure:
 * texts in, violations + measurements out. `beforeIntegrity`/`afterIntegrity`
 * come from the caller's `measureOutputIntegrity` runs (single source —
 * the same counters the scan mode reports).
 */
export function evaluateContentGuards(
  beforeText: string,
  afterText: string,
  beforeIntegrity: OutputIntegrityMetrics,
  afterIntegrity: OutputIntegrityMetrics,
): ContentGuardsResult {
  const violations: ContentGuardViolation[] = [];

  const linksIdentical = multisetsEqual(
    linkMultiset(beforeText),
    linkMultiset(afterText),
  );
  if (!linksIdentical) {
    violations.push({
      guard: "link-multiset",
      detail: "markdown/bare link multiset changed (added, removed, or retargeted)",
    });
  }

  const numbersIdentical = multisetsEqual(
    numberMultiset(beforeText),
    numberMultiset(afterText),
  );
  if (!numbersIdentical) {
    violations.push({
      guard: "number-multiset",
      detail: "number-token multiset changed (added, removed, or altered)",
    });
  }

  const headingsBefore = headingSequence(beforeText);
  const headingsAfter = headingSequence(afterText);
  const headingsSeqIdentical = headingSequencesEqual(headingsBefore, headingsAfter);
  const firstDiff = headingsSeqIdentical
    ? null
    : firstHeadingSequenceDiff(headingsBefore, headingsAfter);
  if (!headingsSeqIdentical) {
    violations.push({
      guard: "heading-sequence",
      detail: `heading level/text/order changed — ${firstDiff}`,
    });
  }

  const degradation = integrityDegradation(beforeIntegrity, afterIntegrity);
  if (degradation.degraded) {
    violations.push({
      guard: "integrity-degradation",
      detail: `output integrity degraded — ${degradation.fields.join("; ")}`,
    });
  }

  const jsonKeysBefore = jsonKeyMultiset(beforeText);
  const jsonKeysAfter = jsonKeyMultiset(afterText);
  const jsonKeysIdentical = multisetsEqual(jsonKeysBefore, jsonKeysAfter);
  if (!jsonKeysIdentical) {
    violations.push({
      guard: "json-key-multiset",
      detail:
        "JSON object-key multiset changed (a key was added, removed, or renamed) — the structured-content skeleton is a contract",
    });
  }

  const htmlTagsBefore = htmlTagMultiset(beforeText);
  const htmlTagsAfter = htmlTagMultiset(afterText);
  const htmlTagsIdentical = multisetsEqual(htmlTagsBefore, htmlTagsAfter);
  if (!htmlTagsIdentical) {
    violations.push({
      guard: "html-tag-multiset",
      detail:
        "HTML/JSX tag multiset changed (a tag was added, removed, renamed, or case-flipped) — markup is not prose",
    });
  }

  return {
    violations,
    measurements: {
      linkMultisetIdentical: linksIdentical,
      numberMultisetIdentical: numbersIdentical,
      headingSequenceIdentical: headingsSeqIdentical,
      headingCountsIdentical: multisetsEqual(
        headingCounts(beforeText),
        headingCounts(afterText),
      ),
      headingsCountBefore: headingsBefore.length,
      headingsCountAfter: headingsAfter.length,
      headingFirstDiff: firstDiff,
      integrityDegraded: degradation.degraded,
      integrityDegradedFields: degradation.fields,
      jsonKeysIdentical,
      jsonKeyCountBefore: Object.values(jsonKeysBefore).reduce(
        (a, b) => a + b,
        0,
      ),
      jsonKeyCountAfter: Object.values(jsonKeysAfter).reduce(
        (a, b) => a + b,
        0,
      ),
      htmlTagsIdentical,
      htmlTagCountBefore: Object.values(htmlTagsBefore).reduce(
        (a, b) => a + b,
        0,
      ),
      htmlTagCountAfter: Object.values(htmlTagsAfter).reduce(
        (a, b) => a + b,
        0,
      ),
    },
    pass: violations.length === 0,
  };
}
