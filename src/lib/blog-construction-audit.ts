/**
 * src/lib/blog-construction-audit.ts — the S1 DETERMINISTIC
 * CONSTRUCTION AUDIT (CONTENT-QUALITY-REPAIR-FIRST, owner order
 * 2026-12-25 — task CONTENT-QUALITY-REPAIR-FIRST-AND-
 * REGRESSION-PREVENTION-2026-12-25).
 *
 * WHAT THIS IS: the VERIFICATION half of S1. The 2026-12-25 pipeline
 * redesign made S1 a PROMPT law (EDITORIAL_CONSTRUCTION_MANDATE in
 * P2) — guidance only, with no measurement that the draft actually
 * carries what its own topic promises. The owner's repair-first order
 * closes that gap deterministically: S1 now MEASURES construction
 * completeness the same way S2 measures arithmetic and S4 measures
 * preservation — zero tokens, zero network, zero DB.
 *
 * THE TOPIC-CONDITIONAL LAW (the order's explicit constraint: «لا تفرض
 * جدولًا أو حسابًا أو عددًا ثابتًا من المراجع على كل موضوع»): nothing
 * is demanded of an article its own title/headings/focus does not
 * PROMISE. An advice piece with no calculation markers is never asked
 * for tables or arithmetic. The audit fires only where the article's
 * own promise makes the element the appropriate content for its
 * topic:
 *   1. CALCULATION PROMISE (a title/H2/focus that promises computing
 *      something — «كيف تحسب السعرات» / "how to calculate calories")
 *      demands a body that actually computes: ≥ 6 distinct absolute
 *      numbers AND ≥ 1 worked-calculation evidence (macro gram
 *      amounts, an explicit sum, or a g/kg × weight pairing). The
 *      measured failure this catches is the published 2026-12-24
 *      article: its heading promised «كيف تحسب السعرات» while its
 *      body carried 2 distinct numbers and zero calculations — and
 *      passed every structural gate (the redesign's §2.3 audit).
 *   2. PLAN PROMISE («خطة» / "plan", «برنامج» / "program"…) is
 *      ADVISORY ONLY (the D-1 promotion law — no detector becomes a
 *      blocking gate before a measured zero-false-positive baseline):
 *      a copyable plan without a table or a ≥4-item step list is
 *      surfaced, never blocked.
 *
 * REPAIR-FIRST SEMANTICS: every violation is a SECTION REBUILD
 * directive, never a rejection-terminus. The finding rides the P4
 * prompt (p4-review composes it beside the S2 science directive) as a
 * BOUNDED construction authorization — add exactly the named missing
 * element, keep everything else polish-only — and is re-measured on
 * the final by the P5 battery, which routes a persistent gap back to
 * p4-review through the existing rerunTarget contract. The draft is
 * never dropped and never regenerated wholesale for a missing section
 * (the order's «أعد بناء القسم الناقص بدل إسقاط المسودة»).
 *
 * HONEST LIMITS: promise detection is lexical (title + H2 headings +
 * focus keyword); an article that deliberately discusses calculation
 * without promising it never fires; the numbers floor counts DISTINCT
 * values in body prose (FAQ excluded both sides, the S4/G1 law) so
 * repeated advice sentences cannot pad it.
 */

import { bindMacrosInSegment } from "./blog-science-review";
import { distinctProseNumbers, stripFaqSectionBody } from "./blog-post-edit-gates";

export type ConstructionLang = "en" | "ar";

/** Distinct absolute numbers a calculation-promising body must carry
 *  (the measured baseline: the failed 2026-12-24 article carried 2;
 *  the redesigned pipeline's compliant draft carried 39 — a healthy
 *  worked example alone typically carries 8+, so 6 is a generous
 *  floor that only the hollow-draft signature falls under). */
export const CALC_PROMISE_NUMBER_FLOOR = 6;

/* ── promise markers (the article's OWN words decide the audit) ─── */

const CALC_PROMISE_MARKERS: Record<ConstructionLang, RegExp[]> = {
  ar: [
    /حساب/, // حساب/حسابك/حسابات
    /احسب/, // احسب/احسبي
    /تحسب/,
    /(?:^|[\s«"(])كم(?:$|[\s»"):؛؟?])/m, // standalone كم (كم بروتينًا؟) — never كمية
    /عدد/,
    /سعرة|سعرات|كالوري/,
    /ماكرو/, // ماكروز/ماكرو
    /نسبة/,
    /معادلة/,
  ],
  en: [
    /calculat/i,
    /how\s+many|how\s+much/i,
    /calorie|kcal/i,
    /macro/i,
    /percent/i,
    /equation/i,
  ],
};

const PLAN_PROMISE_MARKERS: Record<ConstructionLang, RegExp[]> = {
  ar: [/خطة/, /برنامج/, /جدول/, /روتين/],
  en: [/\bplan\b/i, /\bprogram\b/i, /\bschedule\b/i, /\broutine\b/i],
};

function promisesAny(text: string, markers: RegExp[]): boolean {
  return markers.some((re) => re.test(text));
}

/* ── body evidence scanning (all FAQ-stripped) ──────────────────── */

/** ≥ 2 of the 3 macro labels bound to gram figures in one paragraph —
 *  a worked macro plan (reuses S2's list-item binding, one law). */
function hasMacroAmounts(body: string): boolean {
  for (const para of body.split(/\n{2,}/)) {
    const found = bindMacrosInSegment(para);
    const bound = ["p", "c", "f"].filter((k) => (found as Record<string, number | undefined>)[k] !== undefined);
    if (bound.length >= 2) return true;
  }
  return false;
}

/** An explicit arithmetic relation on a line ("A + B = C"). Presence,
 *  not correctness — S2 owns correctness. */
function hasExplicitSum(body: string): boolean {
  return body
    .split("\n")
    .some((line) => /\+/.test(line) && /=/.test(line) && /-?\d/.test(line));
}

/** A g/kg rate riding with a body weight in one section (the
 *  worked-example signature: rate × weight → grams). */
function hasRateWeightPair(body: string): boolean {
  for (const chunk of body.split(/^##[ \t]+.*$/m)) {
    const rate = /(\d+(?:\.\d+)?)\s*(?:غ|غرام|g)\s*\/\s*(?:كغ|كيلوغرام|kg)/.test(chunk);
    const weight = /(\d[\d.,]*)\s*(?:كغ|كيلوغرام|كيلوجرام|kg)\b/.test(chunk);
    if (rate && weight) return true;
  }
  return false;
}

function tableRowCount(body: string): number {
  return body.split("\n").filter((l) => /^\s*\|/.test(l) && /\|/.test(l.slice(1))).length;
}

function listItemCount(body: string): number {
  return body
    .split("\n")
    .filter((l) => /^\s*(?:[-*+]|\d+[.)])\s+\S/.test(l)).length;
}

export interface ConstructionAuditResult {
  /** SECTION REBUILD directives (each self-contained: what is missing,
   *  where, and what rebuilding means). Empty array = the draft's
   *  construction satisfies its own promise. */
  violations: string[];
  /** Non-blocking notes (the plan-structure family — D-1 law). */
  advisories: string[];
  metrics: {
    calculationPromise: boolean;
    planPromise: boolean;
    distinctNumbers: number;
    workedCalculationEvidence: boolean;
    tableRows: number;
    listItems: number;
  };
}

/**
 * @param title the article's title (outline.title).
 * @param headings the outline's H2 sections (outlineHeadings) — the
 *  promise scan includes them because a heading like «كيف تحسب
 *  السعرات» is a promise even when the title is generic.
 * @param focusKeyword the row's focus keyword (optional).
 */
export function runConstructionAudit(args: {
  lang: ConstructionLang;
  title: string;
  draftMd: string;
  headings?: string[];
  focusKeyword?: string;
}): ConstructionAuditResult {
  const { lang, title, draftMd, headings, focusKeyword } = args;

  const body = stripFaqSectionBody(draftMd);
  const bodyH2 = [...body.matchAll(/^##[ \t]+(.+)$/gm)].map((m) => m[1]);
  const promiseSurface = [title, ...(headings ?? []), ...bodyH2, focusKeyword ?? ""]
    .filter(Boolean)
    .join("\n");

  const calculationPromise = promisesAny(promiseSurface, CALC_PROMISE_MARKERS[lang]);
  const planPromise = promisesAny(promiseSurface, PLAN_PROMISE_MARKERS[lang]);

  const violations: string[] = [];
  const advisories: string[] = [];

  const numbers = distinctProseNumbers(draftMd);
  const evidence =
    hasMacroAmounts(body) || hasExplicitSum(body) || hasRateWeightPair(body);

  if (calculationPromise) {
    if (numbers.size < CALC_PROMISE_NUMBER_FLOOR) {
      violations.push(
        `construction gap [«${title.slice(0, 80)}»]: the article promises a calculation workflow but the body carries only ${numbers.size} distinct absolute number(s) (floor: ${CALC_PROMISE_NUMBER_FLOOR}) — REBUILD the calculation sections with real absolute figures a reader can copy (a worked instance in grams/kcal, not percentages alone)`,
      );
    }
    if (!evidence) {
      violations.push(
        `construction gap [«${title.slice(0, 80)}»]: no worked calculation exists in the body (no macro gram amounts, no explicit sum, no g/kg × weight pairing) while the article promises one — REBUILD a complete worked example as its own section: inputs → formula → step-by-step computation → result, every number either present in the draft or arithmetically derived from stated inputs (never invented; the deterministic science check will verify the arithmetic)`,
      );
    }
  }

  if (planPromise) {
    const rows = tableRowCount(body);
    const items = listItemCount(body);
    if (rows === 0 && items < 4) {
      advisories.push(
        `plan structure advisory [«${title.slice(0, 60)}»]: the article promises a copyable plan but the body carries no table and no step list (${items} list item(s)) — consider a weekly table or numbered steps (advisory by the D-1 promotion law: promotion to a blocking gate awaits a measured zero-false-positive baseline)`,
      );
    }
  }

  return {
    violations: [...new Set(violations)],
    advisories,
    metrics: {
      calculationPromise,
      planPromise,
      distinctNumbers: numbers.size,
      workedCalculationEvidence: evidence,
      tableRows: tableRowCount(body),
      listItems: listItemCount(body),
    },
  };
}
