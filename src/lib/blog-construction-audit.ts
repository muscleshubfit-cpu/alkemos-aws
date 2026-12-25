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

/** POST-DEPLOYMENT-CONTENT-QUALITY-VALIDATION (owner order
 *  2026-12-25): the structured gap kinds behind the S1 violations —
 *  the bounded directed-notes composer renders its compact rebuild
 *  order from these kinds (the SAME branches that push the full-text
 *  violations push these — one condition, no fork), so a budgeted
 *  directive never needs to text-surgery the long violation strings. */
export type ConstructionGapKind = "calculation-numbers" | "calculation-worked";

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
  /** The structured kinds of the construction gaps (parallel to
   *  `violations` — POST-DEPLOYMENT-CONTENT-QUALITY-VALIDATION). */
  gapKinds: ConstructionGapKind[];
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
  const gapKinds: ConstructionGapKind[] = [];
  const advisories: string[] = [];

  const numbers = distinctProseNumbers(draftMd);
  const evidence =
    hasMacroAmounts(body) || hasExplicitSum(body) || hasRateWeightPair(body);

  if (calculationPromise) {
    if (numbers.size < CALC_PROMISE_NUMBER_FLOOR) {
      violations.push(
        `construction gap [«${title.slice(0, 80)}»]: the article promises a calculation workflow but the body carries only ${numbers.size} distinct absolute number(s) (floor: ${CALC_PROMISE_NUMBER_FLOOR}) — REBUILD the calculation sections with real absolute figures a reader can copy (a worked instance in grams/kcal, not percentages alone)`,
      );
      gapKinds.push("calculation-numbers");
    }
    if (!evidence) {
      violations.push(
        `construction gap [«${title.slice(0, 80)}»]: no worked calculation exists in the body (no macro gram amounts, no explicit sum, no g/kg × weight pairing) while the article promises one — REBUILD a complete worked example as its own section: inputs → formula → step-by-step computation → result, every number either present in the draft or arithmetically derived from stated inputs (never invented; the deterministic science check will verify the arithmetic)`,
      );
      gapKinds.push("calculation-worked");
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
    gapKinds: [...new Set(gapKinds)],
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

/* ── POST-DEPLOYMENT-CONTENT-QUALITY-VALIDATION (owner order
 * 2026-12-25): the S1 repair-directive builder — the prompt text that
 *  lived inline in the p4-review route moved HERE verbatim (one
 *  wording source, no fork) and gained a budget-aware bounded mode.
 *  Default (no budget) is byte-identical to the route's original
 *  directive. Bounded mode keeps BOTH laws (nothing-else-removed +
 *  never-invent) and renders the gaps from their structured kinds —
 *  compact but complete — instead of letting the 1500-char sanitize
 *  slice cut the channel mid-word (the measured defect: on the
 *  shallow-no-citation drafts — the highest invention-risk class —
 *  the silent cut dropped «never invent a citation» entirely). */
export function buildConstructionRepairDirective(
  audit: { violations: string[]; gapKinds?: ConstructionGapKind[] },
  budgetChars: number = Number.POSITIVE_INFINITY,
): string {
  if (audit.violations.length === 0) return "";
  const header =
    "SECTION REBUILD (bounded authorization): the deterministic construction audit found these gaps — ADD exactly these named elements as new or expanded sections; everything else stays polish-only and no existing section, number, citation or example may be removed:";
  const tail =
    "Every added number must be present in the draft or arithmetically derived from a standard formula with its inputs shown (the science check verifies the arithmetic); never invent a citation — use ONLY instruction 9's verified pages.";
  const full = `${header}\n${audit.violations.map((v) => `- ${v}`).join("\n")}\n${tail}`;
  if (full.length <= budgetChars) return full;

  // Bounded mode: both laws first (they are the safety contract), then
  // every gap rendered compactly from its structured kind — output
  // guaranteed ≤ budgetChars, never a mid-sentence cut.
  const compactHeader =
    "SECTION REBUILD (bounded authorization): ADD exactly these named elements as new or expanded sections; everything else stays polish-only — no existing section, number, citation or example is removed:";
  const compactLaw =
    "Every added number must be present in the draft or arithmetically derived from a standard formula with its inputs shown; never invent a citation — use ONLY instruction 9's verified pages.";
  const compactGapText: Record<ConstructionGapKind, string> = {
    "calculation-numbers": `- calculation promised but the body carries too few distinct absolute numbers (floor ${CALC_PROMISE_NUMBER_FLOOR}) — REBUILD the calculation sections with copyable absolute figures (a worked instance in grams/kcal, not percentages alone)`,
    "calculation-worked": `- no worked calculation exists in the body — REBUILD a complete worked example as its own section (inputs → formula → step-by-step computation → result; derive every number from the draft or a standard formula with its inputs shown)`,
  };
  const kinds = audit.gapKinds ?? [];
  if (kinds.length > 0) {
    const lines: string[] = [compactHeader, compactLaw];
    let added = 0;
    for (const kind of kinds) {
      const text = compactGapText[kind];
      if (lines.join("\n").length + 1 + text.length > budgetChars) break;
      lines.push(text);
      added += 1;
    }
    if (added < kinds.length) {
      // the honesty marker is reserved room, never a silent drop
      let omitted = kinds.length - added;
      let marker = `(+${omitted} further gap(s) omitted here for space — the P5 battery re-verifies every gap)`;
      while (lines.length > 2 && lines.join("\n").length + 1 + marker.length > budgetChars) {
        lines.pop();
        omitted += 1;
        marker = `(+${omitted} further gap(s) omitted here for space — the P5 battery re-verifies every gap)`;
      }
      lines.push(marker);
    }
    return lines.join("\n").slice(0, Math.max(0, budgetChars));
  }
  // No structured kinds (defensive — the audit always sends them):
  // fall back to as many COMPLETE full violations as fit, with an
  // honest omission marker (reserved room — never a silent cut).
  const parts: string[] = [compactHeader, compactLaw];
  let collected = 0;
  for (const v of audit.violations) {
    const bullet = `- ${v}`;
    if (parts.join("\n").length + 1 + bullet.length > budgetChars) break;
    parts.push(bullet);
    collected += 1;
  }
  if (collected < audit.violations.length) {
    const markerFor = (n: number) =>
      `(+${n} further gap(s) omitted here for space — the P5 battery re-verifies every gap)`;
    let omitted = audit.violations.length - collected;
    while (parts.length > 2 && parts.join("\n").length + 1 + markerFor(omitted).length > budgetChars) {
      const last = parts.pop();
      if (!last) break;
      omitted += 1;
    }
    parts.push(markerFor(omitted));
  }
  return parts.join("\n").slice(0, Math.max(0, budgetChars));
}
